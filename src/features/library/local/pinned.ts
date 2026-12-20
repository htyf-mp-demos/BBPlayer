/** 置顶歌单优先；同组按最后修改时间倒序，旧数据保持原有相对顺序。 */
export function sortPinnedPlaylists<T extends { isPinned?: boolean; updatedAt?: number }>(items: T[]): T[] {
  return items.map((item, index) => ({ item, index })).sort((a, b) => {
    const pinDifference = Number(!!b.item.isPinned) - Number(!!a.item.isPinned);

    if (pinDifference) return pinDifference;

    const aTime = Number.isSafeInteger(a.item.updatedAt) && (a.item.updatedAt ?? 0) > 0 ? a.item.updatedAt! : 0;
    const bTime = Number.isSafeInteger(b.item.updatedAt) && (b.item.updatedAt ?? 0) > 0 ? b.item.updatedAt! : 0;

    return bTime - aTime || a.index - b.index;
  }).map(entry => entry.item);
}

/** 在修改前保存快照，兼容调用方原位修改对象。 */
export function playlistSnapshots<T extends { id: string; updatedAt?: number }>(items: T[]) {
  return new Map(items.map(item => [item.id, { json: JSON.stringify(item), updatedAt: item.updatedAt }]));
}

/** 仅为新歌单或实际变化且未显式设置时间的歌单更新修改时间。 */
export function stampPlaylistChanges<T extends { id: string; updatedAt?: number }>(items: T[], snapshots: ReturnType<typeof playlistSnapshots>, now: number): T[] {
  return items.map(item => {
    const before = snapshots.get(item.id);

    return ((!before && item.updatedAt === undefined) || (before && before.json !== JSON.stringify(item) && before.updatedAt === item.updatedAt)) ? { ...item, updatedAt: now } : item;
  });
}
