import type { VideoResult } from '../bilibili';

export interface PendingSharedRemoval {
  id: string;
  accountId: string;
  shareId: string;
  operationAt: number;
  tracks: VideoResult[];
}

export function sharedTrackKey(track: VideoResult): string {
  return track.sharedUniqueKey ?? `bilibili::${track.bvid}${track.cid ? `::${track.cid}` : ''}`;
}

export function applyPendingRemovals<T extends { shareAccountId?: string; shareId?: string; tracks: VideoResult[] }>(playlists: T[], pending: PendingSharedRemoval[]): T[] {
  return playlists.map(playlist => {
    const removed = new Set(pending.filter(item => item.accountId === playlist.shareAccountId && item.shareId === playlist.shareId).flatMap(item => item.tracks.map(sharedTrackKey)));

    return removed.size ? { ...playlist, tracks: playlist.tracks.filter(track => !removed.has(sharedTrackKey(track))) } : playlist;
  });
}

export function acknowledgeRemoval(pending: PendingSharedRemoval[], sent: PendingSharedRemoval) {
  return pending.filter(item => !(item.accountId === sent.accountId && item.shareId === sent.shareId && item.id === sent.id));
}
