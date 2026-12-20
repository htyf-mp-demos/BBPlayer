import type { LocalPlaylist } from './storage';
import type { VideoResult } from './bilibili';

/** 按源歌单选择顺序展开，保留每首曲目的首个出现位置。 */
export function expandDynamicPlaylists(
  playlists: LocalPlaylist[],
  accountId?: string,
): LocalPlaylist[] {
  const byId = new Map(playlists.map(list => [list.id, list]));
  return playlists.map(list => {
    if (!Array.isArray(list.sourceIds)) return list;
    const seen = new Set<string>();
    const tracks: VideoResult[] = [];
    for (const id of list.sourceIds) {
      const source = byId.get(id);
      if (
        !source ||
        source.sourceIds ||
        (source.shareId && (!accountId || source.shareAccountId !== accountId))
      )
        continue;
      for (const track of source.tracks) {
        const key = `${track.bvid}:${track.cid ?? ''}`;
        if (!seen.has(key)) {
          seen.add(key);
          tracks.push(track);
        }
      }
    }
    return { ...list, tracks };
  });
}
