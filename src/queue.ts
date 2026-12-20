/** 对应原版关闭循环、单曲循环和列表循环的顺序。 */
export type RepeatMode = 'off' | 'track' | 'queue';

/** 读取旧歌单时还原队列分集字段，保留共享歌单的服务端信息。 */
export function normalizePlaylistTrack<T extends { cid?: number; queueCid?: number; offline?: boolean }>(track: T): T {
  if (!track || typeof track !== 'object') return track;
  const cid = Number.isSafeInteger(track.queueCid) && track.queueCid! > 0 ? track.queueCid : track.cid;
  return { ...track, cid, queueCid: undefined, offline: undefined };
}

/** 复制到其他歌单时，服务端键和排序键必须由目标歌单重新生成。 */
export function copyTrackForPlaylist<T extends { cid?: number; queueCid?: number; offline?: boolean; sharedUniqueKey?: string; sharedSortKey?: string }>(track: T): T {
  return { ...track, cid: track.queueCid ?? track.cid, queueCid: undefined, offline: undefined, sharedUniqueKey: undefined, sharedSortKey: undefined };
}

/** 复制歌单元数据及有效曲目，不沿用远端关联或共享权限。 */
export function duplicateLocalPlaylist(source: import('./storage').LocalPlaylist, id: string, title: string): import('./storage').LocalPlaylist {
  return {
    id,
    title,
    description: source.description,
    coverUrl: source.coverUrl,
    tracks: source.tracks.filter(track => !track.unavailable).map(copyTrackForPlaylist),
  };
}

/** 按视频和实际分集去重，保留原队列的首次出现顺序。 */
export function newPlaylistTracks<T extends { bvid: string; cid?: number; queueCid?: number; offline?: boolean; sharedUniqueKey?: string; sharedSortKey?: string }>(existing: T[], incoming: T[]): T[] {
  const keys = new Set(existing.map(track => `${track.bvid}:${track.queueCid ?? track.cid ?? ''}`));
  const result: T[] = [];
  for (const item of incoming) {
    const track = copyTrackForPlaylist(item);
    const key = `${track.bvid}:${track.cid ?? ''}`;
    if (keys.has(key)) continue;
    keys.add(key);
    result.push(track);
  }
  return result;
}

/** 与原版曲目唯一键一致，普通视频和指定分 P 使用不同身份。 */
export function isSameQueueTrack(
  track: { bvid: string; cid?: number },
  current: { bvid: string; cid?: number; queueCid?: number } | undefined,
) {
  return !!current && track.bvid === current.bvid && track.cid === (current.queueCid ?? current.cid);
}

/** 向现有队列尾部追加时保留随机遍历顺序，与原版 addToEnd 一致。 */
export function appendQueueOrder(order: number[], nextLength: number): number[] | null {
  const previousLength = order.length;
  if (!Number.isInteger(nextLength) || nextLength <= previousLength ||
      new Set(order).size !== previousLength ||
      order.some(index => !Number.isInteger(index) || index < 0 || index >= previousLength)) return null;

  return [...order, ...Array.from({ length: nextLength - previousLength }, (_, index) => previousLength + index)];
}

/** 手指移动和列表自动滚动共同决定放置位置。 */
export function queueDragTarget(
  from: number,
  length: number,
  translation: number,
  scrollDelta: number,
  rowHeight: number,
): number {
  return Math.max(
    0,
    Math.min(
      length - 1,
      from + Math.round((translation + scrollDelta) / rowHeight),
    ),
  );
}

/** 与原版队列一致：按手指相对行的位置计算插入线和移动后的索引。 */
export function queueDragPlacement(from: number, length: number, translation: number, scrollDelta: number, rowHeight: number, touchOffset: number) {
  const touch = Math.max(0, Math.min(rowHeight, touchOffset));
  const slot = Math.max(0, Math.min(length, Math.round(from + (touch + translation + scrollDelta) / rowHeight)));

  return { slot, to: slot > from ? slot - 1 : slot };
}

export function queueScrollDirection(
  pointerY: number,
  viewportHeight: number,
  edge: number,
): -1 | 0 | 1 {
  if (viewportHeight <= 0) return 0;
  const zone = Math.min(edge, viewportHeight / 2);
  return pointerY < zone ? -1 : pointerY > viewportHeight - zone ? 1 : 0;
}

/** 按分 P 顺序建立播放队列，每一项保留对应 CID。 */
export function partQueue(
  video: import('./bilibili').VideoResult,
  parts: import('./bilibili').Part[],
) {
  return parts.map(part => ({
    ...video,
    title: part.part || video.title,
    mainTrackTitle: video.mainTrackTitle ?? video.title,
    cid: part.cid,
    queueCid: part.cid,
    duration: part.duration,
  }));
}

/** 稍后再看队列保留接口提供的分 P、封面和音频时长。 */
export function toViewQueue(
  items: Awaited<ReturnType<typeof import('./bilibili').getToView>>['list'],
) {
  return items
    .filter(item => !!item.bvid)
    .map(item => ({
      bvid: item.bvid,
      title: item.title,
      author: item.owner?.name ?? '',
      mid: item.owner?.mid,
      pic: item.pic,
      duration: item.duration,
      ...(item.cid && item.cid > 0
        ? { cid: item.cid, queueCid: item.cid }
        : {}),
    }));
}

/** 手动切歌在单曲或列表循环下允许跨越队列边界。 */
export function adjacentIndex(
  index: number,
  length: number,
  direction: -1 | 1,
  repeat: RepeatMode,
): number | null {
  if (length <= 0 || index < 0 || index >= length) return null;
  const next = index + direction;
  if (next >= 0 && next < length) return next;
  if (repeat === 'off') return null;
  return direction === 1 ? 0 : length - 1;
}

/** 自动播放仅在列表循环时跨越末尾，单曲循环由音频组件处理。 */
export function nextOnEnd(
  index: number,
  length: number,
  repeat: RepeatMode,
): number | null {
  return adjacentIndex(index, length, 1, repeat === 'queue' ? 'queue' : 'off');
}

/** 创建以当前曲目为首的随机遍历顺序，保持原队列本身不变。 */
export function shuffleOrder(
  length: number,
  current: number,
  random = Math.random,
): number[] {
  if (length <= 0 || current < 0 || current >= length) return [];
  const remaining = Array.from({ length }, (_, index) => index).filter(
    index => index !== current,
  );
  for (let index = remaining.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [remaining[index], remaining[swap]] = [remaining[swap], remaining[index]];
  }
  return [current, ...remaining];
}

/** 将遍历顺序中的相邻位置映射回原队列下标。 */
export function adjacentInOrder(
  order: number[],
  current: number,
  direction: -1 | 1,
  repeat: RepeatMode,
): number | null {
  const position = order.indexOf(current);
  const next = adjacentIndex(position, order.length, direction, repeat);
  return next === null ? null : order[next];
}

/** 按可见遍历顺序移动项目，保留正在播放的曲目及随机顺序。 */
export function moveQueuePosition<T>(
  queue: T[],
  order: number[],
  current: number,
  from: number,
  to: number,
  shuffle: boolean,
) {
  const length = queue.length;
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to < 0 ||
    from >= length ||
    to >= length ||
    current < 0 ||
    current >= length ||
    order.length !== length ||
    new Set(order).size !== length ||
    order.some(
      index => !Number.isInteger(index) || index < 0 || index >= length,
    )
  )
    return null;
  const nextOrder = [...order];
  nextOrder.splice(to, 0, nextOrder.splice(from, 1)[0]);
  if (shuffle) return { queue: [...queue], order: nextOrder, current };
  const nextQueue = nextOrder.map(index => queue[index]);
  return {
    queue: nextQueue,
    order: nextQueue.map((_, index) => index),
    current: nextOrder.indexOf(current),
  };
}

/** 插入下一首时保留已有遍历顺序，包括随机播放的剩余顺序。 */
export function insertNext<T>(
  queue: T[],
  order: number[],
  current: number,
  track: T,
) {
  if (current < 0 || current >= queue.length) return null;
  const position = order.indexOf(current);
  if (
    position < 0 ||
    order.length !== queue.length ||
    new Set(order).size !== queue.length ||
    order.some(index => index < 0 || index >= queue.length)
  )
    return null;
  const insertAt = current + 1;
  const nextQueue = [
    ...queue.slice(0, insertAt),
    track,
    ...queue.slice(insertAt),
  ];
  const nextOrder = order.map(index => (index >= insertAt ? index + 1 : index));
  nextOrder.splice(position + 1, 0, insertAt);
  return { queue: nextQueue, order: nextOrder };
}

/** 移除曲目并调整下标；移除当前项时选择遍历顺序中的下一项。 */
export function removeQueueEntry<T>(
  queue: T[],
  order: number[],
  current: number,
  removed: number,
) {
  if (
    removed < 0 ||
    removed >= queue.length ||
    current < 0 ||
    current >= queue.length ||
    order.length !== queue.length ||
    new Set(order).size !== queue.length ||
    order.some(index => index < 0 || index >= queue.length)
  )
    return null;
  const position = order.indexOf(current);
  const nextOriginal =
    removed === current
      ? (order[position + 1] ?? order[position - 1])
      : undefined;
  const nextCurrent = removed === current ? nextOriginal : current;
  return {
    queue: queue.filter((_, index) => index !== removed),
    current:
      nextCurrent === undefined
        ? -1
        : nextCurrent - (removed < nextCurrent ? 1 : 0),
    nextOriginal,
    order: order
      .filter(index => index !== removed)
      .map(index => index - (index > removed ? 1 : 0)),
  };
}

/** 反转当前曲目之后的队列；随机播放下与原版一样不改变顺序。 */
export function reverseRemainingQueue<T>(queue: readonly T[], current: number, shuffle: boolean): T[] | null {
  if (shuffle || !Number.isInteger(current) || current < 0 || current >= queue.length - 1) return null;
  return [...queue.slice(0, current + 1), ...queue.slice(current + 1).reverse()];
}

/** 初次展开时将当前行尽量居中，并限制在列表可滚动范围内。 */
export function queueInitialOffset(position: number, rowHeight: number, viewport: number, content: number): number {
  if (!Number.isInteger(position) || position < 0 || rowHeight <= 0 || viewport <= 0 || content <= 0) return 0;
  return Math.max(0, Math.min(content - viewport, (position + 0.5) * rowHeight - viewport / 2));
}
