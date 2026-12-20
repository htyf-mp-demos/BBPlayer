import type { VideoResult } from '../bilibili';
import type { Changes } from './api';
import type { PendingSharedRemoval } from './pending-removal';
import type { PendingSharedAddition, PendingSharedReorder } from './pending-tracks';

export type PendingTrackChange =
  | { kind: 'add'; item: PendingSharedAddition }
  | { kind: 'remove'; item: PendingSharedRemoval }
  | { kind: 'reorder'; item: PendingSharedReorder };

interface SyncTrackDependencies {
  isCurrent: (change: PendingTrackChange) => boolean;
  getChanges: (shareId: string) => Promise<Changes>;
  videos: (changes: Changes) => VideoResult[];
  add: (item: PendingSharedAddition, tracks: VideoResult[], previousTop: string | null) => Promise<{ applied_at: number }>;
  remove: (item: PendingSharedRemoval) => Promise<{ applied_at: number }>;
  planReorder: (tracks: VideoResult[], item: PendingSharedReorder) => { track_unique_key: string; sort_key: string } | null;
  reorder: (item: PendingSharedReorder, plan: { track_unique_key: string; sort_key: string }) => Promise<{ applied_at: number }>;
}

/** 同步一个操作；取消或队列被替换后不能继续发出修改请求。 */
export async function syncTrackChange(change: PendingTrackChange, deps: SyncTrackDependencies): Promise<'applied' | 'canceled'> {
  if (!deps.isCurrent(change)) return 'canceled';

  if (change.kind === 'remove') {
    await deps.remove(change.item);
  } else {
    const response = await deps.getChanges(change.item.shareId);

    if (!deps.isCurrent(change)) return 'canceled';

    if (response.has_more) throw new Error('共享歌单尚未完整加载');

    const remote = deps.videos(response);
    if (change.kind === 'add') {
      const existing = new Set(remote.map(track => `${track.bvid}:${track.cid ?? ''}`));
      const additions = change.item.tracks.filter(track => !existing.has(`${track.bvid}:${track.cid ?? ''}`));

      if (additions.length) await deps.add(change.item, additions, remote[0]?.sharedSortKey ?? null);
    } else {
      const plan = deps.planReorder(remote, change.item);

      if (plan) await deps.reorder(change.item, plan);
    }
  }

  return deps.isCurrent(change) ? 'applied' : 'canceled';
}
