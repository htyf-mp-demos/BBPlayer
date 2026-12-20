import type { Part, VideoResult } from '../../../bilibili';
import type { LocalPlaylist } from '../../../storage';

/** 只保存可显示的作者，以及可用于跳转的有效 B 站用户 ID。 */
export function remotePlaylistAuthor(name: string | undefined, mid?: number): LocalPlaylist['remoteAuthor'] {
  if (!name?.trim()) return undefined;

  return Number.isSafeInteger(mid) && mid! > 0 ? { name, mid } : { name };
}

/** 保持远端顺序；所有分 P 成功后才返回完整快照，失败时不产生部分歌单。 */
export async function prepareFavoriteSync(
  videos: VideoResult[],
  expand: boolean,
  getParts: (bvid: string, signal: AbortSignal) => Promise<Part[]>,
  signal: AbortSignal,
  onProgress: (completed: number, total: number) => void,
  existing: VideoResult[] = [],
): Promise<VideoResult[]> {
  const grouped = new Map<string, VideoResult[]>();
  for (const track of existing) {
    const tracks = grouped.get(track.bvid) ?? [];
    tracks.push(track);
    grouped.set(track.bvid, tracks);
  }
  if (!expand) return videos.map(video => {
    const previous = grouped.get(video.bvid);
    return previous?.length === 1 && previous[0].cid === undefined
      ? { ...previous[0], unavailable: video.unavailable }
      : { ...video };
  });
  const results: VideoResult[][] = new Array(videos.length);
  let next = 0;
  let completed = 0;
  async function worker() {
    while (true) {
      if (signal.aborted) throw new Error('同步已取消');
      const index = next++;
      if (index >= videos.length) return;
      const video = videos[index];
      const previous = grouped.get(video.bvid);
      if (previous?.some(track => track.cid !== undefined)) {
        results[index] = previous.map(track => ({ ...track, unavailable: video.unavailable }));
        onProgress(++completed, videos.length);
        continue;
      }
      if (video.unavailable) {
        results[index] = [previous?.length === 1
          ? { ...previous[0], unavailable: true }
          : { ...video }];
        onProgress(++completed, videos.length);
        continue;
      }
      if (video.pageCount === 1) {
        results[index] = [previous?.length === 1 && previous[0].cid === undefined
          ? { ...previous[0], unavailable: undefined }
          : { ...video }];
        onProgress(++completed, videos.length);
        continue;
      }
      const parts = await getParts(video.bvid, signal);

      if (signal.aborted) throw new Error('同步已取消');

      if (!parts.length) throw new Error(`无法获取 ${video.title} 的分 P`);

      if (video.pageCount && parts.length !== video.pageCount) throw new Error(`${video.title} 的分 P 数据不完整，请重试`);

      results[index] =
        parts.length === 1
          ? [previous?.length === 1 && previous[0].cid === undefined
              ? { ...previous[0], unavailable: undefined }
              : { ...video }]
          : parts.map(part => ({
              ...video,
              title: part.part,
              mainTrackTitle: video.mainTrackTitle ?? video.title,
              cid: part.cid,
              duration: part.duration,
            }));
      onProgress(++completed, videos.length);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(4, videos.length) }, () => worker()),
  );
  return results.flat();
}

/** 如果同步期间本地列表被修改或删除，不覆盖用户的新操作。 */
export function replaceFavoriteTracks<
  T extends { id: string; tracks: VideoResult[]; remoteAuthor?: LocalPlaylist['remoteAuthor'] },
>(items: T[], id: string, original: string, tracks: VideoResult[], syncedAt?: number, author?: LocalPlaylist['remoteAuthor']): T[] {
  const item = items.find(entry => entry.id === id);
  if (!item) throw new Error('歌单已被删除');

  if (JSON.stringify(item.tracks) !== original)
    throw new Error('歌单在同步期间已发生变化，请重新同步');

  return items.map(entry => {
    if (entry.id !== id) return entry;

    const remoteAuthor = !entry.remoteAuthor?.name?.trim() ? author
      : !entry.remoteAuthor.mid && author?.name === entry.remoteAuthor.name ? { ...entry.remoteAuthor, mid: author.mid }
        : entry.remoteAuthor;
    const updated = { ...entry, tracks };

    if (syncedAt !== undefined) Object.assign(updated, { lastSyncedAt: syncedAt });

    if (remoteAuthor) updated.remoteAuthor = remoteAuthor;

    return updated;
  });
}

/** 新建或更新远端副本时，校验请求开始后本地内容没有变化。 */
export function commitRemoteTracks<
  T extends { id: string; title: string; tracks: VideoResult[]; remoteAuthor?: LocalPlaylist['remoteAuthor'] },
>(
  items: T[],
  id: string,
  title: string,
  tracks: VideoResult[],
  original: string | null,
  initial?: Pick<LocalPlaylist, 'description' | 'coverUrl' | 'remoteSource' | 'remoteAuthor'>,
  syncedAt?: number,
): T[] {
  const existing = items.find(item => item.id === id);
  if (original === null) {
    if (existing) throw new Error('歌单在同步期间已创建，请重新同步');
    return [...items, { ...initial, id, title, tracks, ...(syncedAt === undefined ? {} : { lastSyncedAt: syncedAt }) } as T];
  }
  return replaceFavoriteTracks(items, id, original, tracks, syncedAt, initial?.remoteAuthor);
}
