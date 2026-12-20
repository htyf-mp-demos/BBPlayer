import type { LocalPlaylist } from '../../../storage';

/** 旧数据可能只保留约定 ID，新数据优先根据来源字段查找。 */
export function findLinkedPlaylist<T extends Pick<LocalPlaylist, 'id' | 'remoteSource'>>(
  playlists: T[], type: 'favorite' | 'collection' | 'series' | 'multi_page', id: number,
): T | undefined {
  return playlists.find(item => item.remoteSource?.type === type && item.remoteSource.id === id) ??
    playlists.find(item => item.id === `bilibili:${type}:${id}` && !item.remoteSource);
}
