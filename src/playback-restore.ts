import type { QueueTrack } from './downloads/queue';

export interface PlaybackSnapshot {
  queue: QueueTrack[];
  index: number;
  cid: number;
  position: number;
  offline: boolean;
  mode?: import('./features/player/utils/playerPreference').PlayerMode;
}

/** 加载新分集期间不能把旧分集和新队列一起写入恢复快照。 */
export function canPersistPlaybackSnapshot(state: {
  videoBvid?: string;
  selectedBvid: string | null;
  selectedCid?: number;
  queueBvid?: string;
  requestingPart: boolean;
  pendingSelection: { bvid: string; cid: number } | null;
}): boolean {
  const { videoBvid, selectedBvid, selectedCid, queueBvid, requestingPart, pendingSelection } = state;

  return !!videoBvid && selectedBvid === videoBvid && selectedCid !== undefined &&
    queueBvid === videoBvid && !requestingPart &&
    (!pendingSelection || (pendingSelection.bvid === videoBvid && pendingSelection.cid === selectedCid));
}

/** 拒绝损坏或不完整的快照，避免启动时打开错误的歌曲。 */
export function parsePlaybackSnapshot(
  raw: string | undefined,
): PlaybackSnapshot | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as PlaybackSnapshot;
    if (
      !Array.isArray(value.queue) ||
      !value.queue.length ||
      !value.queue.every(
        track =>
          track &&
          typeof track.bvid === 'string' &&
          /^BV[0-9A-Za-z]+$/.test(track.bvid) &&
          typeof track.title === 'string' &&
          typeof track.author === 'string' &&
          (track.cid === undefined ||
            (Number.isSafeInteger(track.cid) && track.cid > 0)) &&
          // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 持久化快照来自外部存储，须先检查类型。
          (track.offline === undefined || typeof track.offline === 'boolean') &&
          (track.queueCid === undefined ||
            (Number.isSafeInteger(track.queueCid) && track.queueCid > 0)),
      ) ||
      !Number.isSafeInteger(value.index) ||
      value.index < 0 ||
      value.index >= value.queue.length ||
      !Number.isSafeInteger(value.cid) ||
      value.cid <= 0 ||
      !Number.isFinite(value.position) ||
      value.position < 0 ||
      typeof value.offline !== 'boolean' ||
      (value.mode !== undefined &&
        value.mode !== 'music' &&
        value.mode !== 'podcast')
    )
      return null;
    return value;
  } catch {
    return null;
  }
}
