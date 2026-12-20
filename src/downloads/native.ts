import * as FS from '@dr.pogodin/react-native-fs';
import {
  saveDocuments,
  errorCodes,
  isErrorWithCode,
} from '@react-native-documents/picker';
import { htyf } from '../../app.json';
import { getAudioUrls, mediaHeaders } from '../bilibili';
import {
  readAudioQuality,
  readCdnPreference,
  readDownloadParallelism,
  readLyrics,
  saveTrackLoudness,
  storage,
} from '../storage';
import { createDownloadService, downloadId, type DownloadTask } from './service';
import type { VideoResult, Part } from '../bilibili';
import { exportDownloads } from './export';
import { emitRuntimeEvent } from '../logs/events';
import { createDownloadDiagnostics } from './diagnostics';
import { CoverProcessingError, extractFmp4Flac, toStandardLrc } from './flac';
import { Buffer } from 'react-native-quick-crypto';
import { staleExportDirectories } from './temp-cache';
import { coverUrl, parseCover } from './cover';
import { cropExportCover } from './crop-native';
import { createCoverQueue } from './cover-queue';
import { writeTaggedMp4 } from './mp4-write';

const key = 'downloads.tasks';
const activeExports = new Set<string>();
const cacheRoot = `${FS.CachesDirectoryPath}/${htyf.appid}`;
const coverRoot = `${FS.DocumentDirectoryPath}/${htyf.appid}/covers`;
const coverPath = (id: string) => `${coverRoot}/${id}.image`;
const coverListeners = new Set<() => void>();
const encodeExportText = (text: string) => Uint8Array.from(Buffer.from(text, 'utf8'));

export function subscribeCachedCovers(listener: () => void) {
  coverListeners.add(listener);
  return () => { coverListeners.delete(listener); };
}
export async function getCachedCoverUri(video: VideoResult, part: Part) {
  const id = downloadId(video, part);
  return await readCachedCover(id) ? `file://${coverPath(id)}` : undefined;
}

async function staleExports() {
  if (!(await FS.exists(cacheRoot))) return [];
  const entries = await FS.readDir(cacheRoot);
  const names = staleExportDirectories(entries.filter(entry => entry.isDirectory()).map(entry => entry.name), activeExports, Date.now());
  return names.map(name => `${cacheRoot}/${name}`);
}

/** 只管理中断后遗留的导出副本，不触碰宿主或其他小程序的缓存。 */
export async function getStaleExportUsage() {
  const directories = await staleExports();
  let bytes = 0;
  for (const directory of directories) {
    for (const entry of await FS.readDir(directory)) {
      if (entry.isFile() && Number.isFinite(entry.size) && entry.size > 0) bytes += entry.size;
    }
  }
  return { count: directories.length, bytes };
}

export async function clearStaleExports() {
  const directories = await staleExports();
  let removed = 0;
  for (const directory of directories) {
    if (activeExports.has(directory.slice(cacheRoot.length + 1))) continue;
    await FS.unlink(directory);
    removed++;
  }
  return removed;
}

async function fetchExportCover(url: string | undefined, directory: string, signal: AbortSignal) {
  const source = coverUrl(url);
  if (!source || signal.aborted) return undefined;
  const target = `${directory}/cover.tmp`;
  const maximum = 5 * 1024 * 1024;
  const job = FS.downloadFile({
    fromUrl: source, toFile: target, headers: mediaHeaders,
    connectionTimeout: 10000, readTimeout: 10000,
    begin: event => { if (event.contentLength > maximum) FS.stopDownload(event.jobId); },
    progress: event => { if (event.bytesWritten > maximum) FS.stopDownload(event.jobId); },
  });
  const stop = () => FS.stopDownload(job.jobId);
  signal.addEventListener('abort', stop);
  if (signal.aborted) stop();
  try {
    const result = await job.promise;
    if (result.statusCode < 200 || result.statusCode >= 300 || result.bytesWritten <= 0 || result.bytesWritten > maximum || signal.aborted) return undefined;
    const stat = await FS.stat(target);
    if (stat.size <= 0 || stat.size > maximum) return undefined;
    return parseCover(new Uint8Array(await FS.readFile(target, 'ArrayBuffer')));
  } finally {
    signal.removeEventListener('abort', stop);
    if (await FS.exists(target)) await FS.unlink(target).catch(() => {});
  }
}

async function readCachedCover(id: string) {
  const path = coverPath(id);
  if (!(await FS.exists(path))) return undefined;
  const stat = await FS.stat(path);
  if (stat.size <= 0 || stat.size > 5 * 1024 * 1024) return undefined;
  return parseCover(new Uint8Array(await FS.readFile(path, 'ArrayBuffer')));
}

const coverQueue = createCoverQueue<DownloadTask>({
  async cache(task, signal) {
    if (await readCachedCover(task.id)) return true;
    if (!coverUrl(task.video.pic)) return false;
    const tempDirectory = `${cacheRoot}/cover-${task.id}`;
    const temporary = `${coverRoot}/${task.id}.part`;
    await FS.mkdir(tempDirectory);
    await FS.mkdir(coverRoot);
    try {
      const image = await fetchExportCover(task.video.pic, tempDirectory, signal);
      if (!image || signal.aborted) return false;
      await FS.writeFile(temporary, image.data.slice().buffer, 'ArrayBuffer');
      if (signal.aborted) return false;
      const target = coverPath(task.id);
      if (await FS.exists(target)) await FS.unlink(target);
      if (signal.aborted) return false;
      await FS.moveFile(temporary, target);
      coverListeners.forEach(listener => listener());
      return true;
    } finally {
      if (await FS.exists(temporary)) await FS.unlink(temporary).catch(() => {});
      if (await FS.exists(tempDirectory)) await FS.unlink(tempDirectory).catch(() => {});
    }
  },
  async remove(id) {
    const target = coverPath(id);
    if (await FS.exists(target)) await FS.unlink(target);
    coverListeners.forEach(listener => listener());
  },
});
export const retryMissingCovers = () => coverQueue.retry();
export const getCoverProgress = () => coverQueue.snapshot();
export const subscribeCoverProgress = (listener: () => void) => coverQueue.subscribe(listener);

export const downloads = createDownloadService({
  read() {
    try {
      const data: unknown = JSON.parse(storage.getString(key) ?? '[]');

      return Array.isArray(data) ? (data as DownloadTask[]) : [];
    } catch {
      return [];
    }
  },
  write: tasks => storage.set(key, JSON.stringify(tasks)),
  directory: `${FS.DocumentDirectoryPath}/${htyf.appid}/downloads`,
  mkdir: path => FS.mkdir(path),
  exists: FS.exists,
  unlink: FS.unlink,
  move: FS.moveFile,
  removeExtra: id => coverQueue.remove(id),
  resolve: (video, part, signal) =>
    getAudioUrls(
      video.bvid,
      part.cid,
      signal,
      readAudioQuality(),
      readCdnPreference(),
      false,
      value => { if (!signal.aborted) saveTrackLoudness(video.bvid, part.cid, value); },
    ),
  download(url, toFile, progress) {
    const job = FS.downloadFile({
      fromUrl: url,
      toFile,
      headers: mediaHeaders,
      progressInterval: 500,
      progress: event => progress(event.bytesWritten, event.contentLength),
    });

    return { promise: job.promise, stop: () => FS.stopDownload(job.jobId) };
  },
});

downloads.setParallelism(readDownloadParallelism());

const recordDownload = createDownloadDiagnostics(downloads.snapshot(), event =>
  emitRuntimeEvent(event === 'download.failed' ? 'warning' : 'info', event),
);

downloads.subscribe(() => recordDownload(downloads.snapshot()));
downloads.subscribe(() => coverQueue.sync(downloads.snapshot()));
coverQueue.sync(downloads.snapshot());

storage.addOnValueChangedListener(key => {
  if (key === 'downloads.parallelism')
    downloads.setParallelism(readDownloadParallelism());
});

/** 仅统计小程序下载目录中已登记且实际存在的音频文件。 */
export async function getDownloadUsage() {
  const completed = downloads
    .snapshot()
    .filter(task => task.state === 'completed');

  const results = await Promise.all(
    completed.map(async task => {
      const path = `${FS.DocumentDirectoryPath}/${htyf.appid}/downloads/${task.id}.m4a`;

      if (!(await FS.exists(path))) return { bytes: 0, missing: true };
      const stat = await FS.stat(path);
      const bytes = Number(stat.size);

      if (!Number.isFinite(bytes) || bytes < 0)
        throw new Error('下载文件大小无效');

      const imagePath = coverPath(task.id);
      const imageSize = await FS.exists(imagePath) ? Number((await FS.stat(imagePath)).size) : 0;
      return { bytes: bytes + (Number.isFinite(imageSize) && imageSize > 0 ? imageSize : 0), missing: false };
    }),
  );

  return {
    count: completed.length,
    missing: results.filter(result => result.missing).length,
    bytes: results.reduce(
      (sum, result) => sum + (Number.isFinite(result.bytes) ? result.bytes : 0),
      0,
    ),
  };
}

export async function exportDownloadFiles(
  tasks: DownloadTask[],
  signal: AbortSignal,
  onProgress: (current: number, total: number) => void,
  options: { embedLyrics: boolean; convertToLrc: boolean; cropCoverArt?: boolean; filenamePattern?: string } = { embedLyrics: false, convertToLrc: false },
) {
  const name = `export-${Date.now()}-${Math.random().toString(36).slice(2) || '0'}`;
  const directory = `${cacheRoot}/${name}`;
  activeExports.add(name);

  try {
    await FS.mkdir(directory);

    return await exportDownloads(
      tasks,
      {
        async prepare(task, filename) {
          const uri = await downloads.localUri(task.video, task.part);

          if (!uri) throw new Error('下载文件不存在');
          const source = uri.replace(/^file:\/\//, '');
          const flacTarget = `${directory}/${filename.replace(/\.m4a$/i, '.flac')}`;
          const lyricKey = task.part.page === 1 ? task.video.bvid : `${task.video.bvid}.${task.part.cid}`;
          const lrc = options.embedLyrics ? readLyrics(lyricKey).lrc : '';
          const values = { title: task.video.title, artist: task.video.author || 'Unknown', album: task.video.title, lyrics: options.convertToLrc ? toStandardLrc(lrc) : lrc };

          const cover = async () => {
            const image = (await readCachedCover(task.id)) ?? await fetchExportCover(task.video.pic, directory, signal);

            if (!image || !options.cropCoverArt) return image;

            try { return await cropExportCover(image, directory); }
            catch { throw new CoverProcessingError(); }
          };

          try {
            const info = await FS.stat(source);

            const extracted = await extractFmp4Flac({
              size: info.size,
              read: async (position, length) => new Uint8Array(await FS.read(source, length, position, 'ArrayBuffer')),
              write: data => FS.writeFile(flacTarget, data.slice().buffer, 'ArrayBuffer'),
              append: data => FS.appendFile(flacTarget, data.slice().buffer, 'ArrayBuffer'),
            }, signal, {
              values,
              encode: encodeExportText,
              cover,
            });

            if (extracted) return flacTarget;
          } catch (error) {
            if (await FS.exists(flacTarget)) await FS.unlink(flacTarget).catch(() => {});

            if (signal.aborted) throw error;

            if (error instanceof CoverProcessingError) throw error;
            // 与原版一致：无法提取 FLAC 时回退原 MP4 文件。
          }

          const target = `${directory}/${filename}`;

          try {
            const info = await FS.stat(source);

            const image = await cover().catch(error => {
              if (signal.aborted || error instanceof CoverProcessingError) throw error;

              return undefined;
            });

            const tagged = await writeTaggedMp4({
              size: info.size,
              read: async (position, length) => new Uint8Array(await FS.read(source, length, position, 'ArrayBuffer')),
              write: data => FS.writeFile(target, data.slice().buffer, 'ArrayBuffer'),
              append: data => FS.appendFile(target, data.slice().buffer, 'ArrayBuffer'),
            }, signal, { ...values, cover: image }, encodeExportText);

            if (tagged) return target;
          } catch (error) {
            if (await FS.exists(target)) await FS.unlink(target).catch(() => {});

            if (signal.aborted || error instanceof CoverProcessingError) throw error;
            // 不支持的 MP4 结构仍按原版导出原文件。
          }

          try {
            await FS.copyFile(source, target);
          } catch (error) {
            if (await FS.exists(target))
              await FS.unlink(target).catch(() => {});
            throw error;
          }

          return target;
        },
        async save(path, filename) {
          const result = await saveDocuments({
            sourceUris: [encodeURI(`file://${path}`).replace(/#/g, '%23')],
            fileName: filename,
            mimeType: filename.endsWith('.flac') ? 'audio/flac' : 'audio/mp4',
            copy: true,
          });

          if (result[0]?.error) throw new Error(result[0].error);
        },
        cleanup: path => FS.unlink(path),
        isCanceled: error =>
          isErrorWithCode(error) &&
          error.code === errorCodes.OPERATION_CANCELED,
      },
      signal,
      onProgress,
      options.filenamePattern,
    );
  } finally {
    try {
      if (await FS.exists(directory)) await FS.unlink(directory).catch(() => {});
    } finally {
      activeExports.delete(name);
    }
  }
}
