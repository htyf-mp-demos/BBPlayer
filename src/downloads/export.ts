import type { DownloadTask } from './service';

const variables = /\{(?:id|name|artist|bvid|cid)\}/g;

export function exportPatternHasVariable(pattern: string): boolean {
  return /\{(?:id|name|artist|bvid|cid)\}/.test(pattern);
}

export function exportFileName(task: DownloadTask, pattern = '{name}'): string {
  if (!/^BV[0-9A-Za-z]+_[1-9]\d*$/.test(task.id))
    throw new Error('下载编号无效');
  const values: Record<string, string> = {
    id: `bilibili::${task.video.bvid}::${task.part.cid}`,
    name: task.video.title || task.id,
    artist: task.video.author || 'Unknown',
    bvid: task.video.bvid,
    cid: String(task.part.cid),
  };
  const effectivePattern = pattern.trim() && exportPatternHasVariable(pattern) ? pattern : '{name}';
  const safe = effectivePattern.replace(variables, token => values[token.slice(1, -1)])
    .replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g, '_')
    .trim()
    .replace(/[. ]+$/g, '');
  // 按 UTF-8 字节截断并保留扩展名空间，避免截断代理对。
  let title = '';
  let bytes = 0;
  for (const character of safe) {
    const code = character.codePointAt(0) ?? 0;
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes + size > 200) break;
    title += character;
    bytes += size;
  }
  title = title.replace(/[. ]+$/g, '') || task.id;
  return `${title}.m4a`;
}

export interface ExportDependencies {
  prepare(task: DownloadTask, filename: string): Promise<string>;
  save(path: string, filename: string): Promise<void>;
  cleanup(path: string): Promise<void>;
  isCanceled(error: unknown): boolean;
}

/** 逐首交由系统保存，支持部分成功、取消和失败汇总。 */
export async function exportDownloads(
  tasks: DownloadTask[],
  deps: ExportDependencies,
  signal: AbortSignal,
  onProgress: (current: number, total: number) => void,
  filenamePattern = '{name}',
) {
  let succeeded = 0;
  const failures: string[] = [];
  let cancelled = false;
  for (let index = 0; index < tasks.length; index++) {
    if (signal.aborted) {
      cancelled = true;
      break;
    }
    const task = tasks[index];
    let path: string | undefined;
    onProgress(index + 1, tasks.length);
    try {
      const filename = exportFileName(task, filenamePattern);
      path = await deps.prepare(task, filename);
      if (signal.aborted) {
        cancelled = true;
        break;
      }
      const actualFilename = path.endsWith('.flac') ? filename.replace(/\.m4a$/i, '.flac') : filename;
      await deps.save(path, actualFilename);
      succeeded++;
    } catch (error) {
      if (signal.aborted || deps.isCanceled(error)) {
        cancelled = true;
        break;
      }
      failures.push(
        `${task.video.title}：${error instanceof Error ? error.message : '导出失败'}`,
      );
    } finally {
      if (path) await deps.cleanup(path).catch(() => {});
    }
  }
  return { succeeded, failures, cancelled };
}
