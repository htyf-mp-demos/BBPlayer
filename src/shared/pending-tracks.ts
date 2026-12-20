import type { VideoResult } from '../bilibili';
import { sharedTrackKey, type PendingSharedRemoval } from './pending-removal.ts';

export interface PendingSharedAddition {
  id: string;
  accountId: string;
  shareId: string;
  operationAt: number;
  tracks: VideoResult[];
}

export interface PendingSharedReorder {
  id: string;
  accountId: string;
  shareId: string;
  operationAt: number;
  sourceKey: string;
  targetKey: string;
  placement: 'before' | 'after';
  orderedKeys: string[];
}

/** 固定拖拽意图；协作者改动顺序后依然放在目标前或后。 */
export function moveRelative(tracks: VideoResult[], sourceKey: string, targetKey: string, placement: 'before' | 'after') {
  const source = tracks.findIndex(track => sharedTrackKey(track) === sourceKey);
  const target = tracks.findIndex(track => sharedTrackKey(track) === targetKey);

  if (source < 0 || target < 0 || source === target) return tracks;

  const result = [...tracks];
  const [moved] = result.splice(source, 1);
  const targetAfterRemoval = result.findIndex(track => sharedTrackKey(track) === targetKey);
  result.splice(targetAfterRemoval + (placement === 'after' ? 1 : 0), 0, moved);

  return result;
}

export function applyPendingTracks<T extends { shareAccountId?: string; shareId?: string; tracks: VideoResult[] }>(
  playlists: T[], additions: PendingSharedAddition[], removals: PendingSharedRemoval[], reorders: PendingSharedReorder[] = [],
): T[] {
  const operations = [
    ...additions.map(item => ({ ...item, kind: 'add' as const })),
    ...removals.map(item => ({ ...item, kind: 'remove' as const })),
  ].sort((a, b) => a.operationAt - b.operationAt);

  return playlists.map(playlist => {
    let tracks = playlist.tracks;
    const latestOrder = reorders.filter(item => item.accountId === playlist.shareAccountId && item.shareId === playlist.shareId)
      .reduce<PendingSharedReorder | undefined>((latest, item) => !latest || item.operationAt > latest.operationAt ? item : latest, undefined);

    const applyOperations = (afterReorder: boolean) => {
      for (const operation of operations) {
        if (operation.accountId !== playlist.shareAccountId || operation.shareId !== playlist.shareId) continue;
        if ((latestOrder ? operation.operationAt > latestOrder.operationAt : false) !== afterReorder) continue;
        const keys = new Set(operation.tracks.map(sharedTrackKey));
        tracks = operation.kind === 'remove'
          ? tracks.filter(track => !keys.has(sharedTrackKey(track)))
          : [...operation.tracks, ...tracks.filter(track => !keys.has(sharedTrackKey(track)))];
      }
    };

    applyOperations(false);
    if (latestOrder) {
      const byKey = new Map(tracks.map(track => [sharedTrackKey(track), track]));
      const ordered = latestOrder.orderedKeys.map(key => byKey.get(key)).filter((track): track is VideoResult => !!track);
      const known = new Set(latestOrder.orderedKeys);
      let index = 0;
      tracks = tracks.map(track => known.has(sharedTrackKey(track)) ? ordered[index++] : track);
    }
    applyOperations(true);

    return tracks === playlist.tracks ? playlist : { ...playlist, tracks };
  });
}

export function acknowledgeAddition(pending: PendingSharedAddition[], sent: PendingSharedAddition) {
  return pending.filter(item => !(item.id === sent.id && item.accountId === sent.accountId && item.shareId === sent.shareId));
}
