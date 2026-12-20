import type { LocalPlaylist } from '../storage';
import { sharedVideos, type Changes } from './api.ts';

/** 与服务端查询时间窗口保留重叠；同一变更可安全重复合并。 */
export function sharedPullCursor(playlist: LocalPlaylist): number {
  return Number.isSafeInteger(playlist.shareUpdatedAt) &&
    (playlist.shareUpdatedAt ?? 0) > 0 &&
    playlist.tracks.every(
      track =>
        !!track.sharedUniqueKey && typeof track.sharedSortKey === 'string',
    )
    ? Math.max(0, playlist.shareUpdatedAt! - 5000)
    : 0;
}

/** 只接受完整、时间不倒退的增量响应。 */
export function applySharedChanges(
  playlist: LocalPlaylist,
  changes: Changes,
  since: number,
): LocalPlaylist {
  if (
    changes.has_more ||
    !Number.isSafeInteger(changes.server_time) ||
    changes.server_time < since
  )
    throw new Error('共享歌单同步数据不完整');
  return {
    ...playlist,
    title: changes.metadata?.title ?? playlist.title,
    description: changes.metadata?.description === undefined ? playlist.description : changes.metadata.description ?? '',
    coverUrl: changes.metadata?.cover_url === undefined ? playlist.coverUrl : changes.metadata.cover_url ?? '',
    tracks: sharedVideos(changes, since ? playlist.tracks : []),
    shareUpdatedAt: changes.server_time,
  };
}

/** 响应返回前本地歌单变动时不写入。 */
export function commitSharedPull(
  items: LocalPlaylist[],
  before: LocalPlaylist,
  after: LocalPlaylist,
): LocalPlaylist[] {
  return items.map(item =>
    item.id === before.id && JSON.stringify(item) === JSON.stringify(before)
      ? after
      : item,
  );
}
