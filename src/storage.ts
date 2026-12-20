import { createMMKV } from 'react-native-mmkv';
import type { AudioQuality } from './audio-quality';
import { applyTrackMetadata, metadataKey, parseTrackMetadata, queueTrackCid, type TrackMetadata } from './track-metadata';
import type { QueueTrack } from './downloads/queue';
import { acknowledgeTitle, applyPendingTitles, queueTitle, type PendingSharedTitle } from './shared/pending-title';
import { acknowledgeRemoval, type PendingSharedRemoval } from './shared/pending-removal';
import { acknowledgeAddition, applyPendingTracks, type PendingSharedAddition, type PendingSharedReorder } from './shared/pending-tracks';
import { makeSharedTracks } from './shared/api';
import { activeSyncFailures, putSyncFailure, type SharedSyncFailure } from './shared/sync-failures';
import {
  parseTrackResume,
  validTrackResume,
  type TrackResumeRecord,
} from './track-resume';

import { htyf } from '../app.json';
import type { VideoResult } from './bilibili';
import { expandDynamicPlaylists } from './dynamic-playlist';
import {
  parsePlaybackSnapshot,
  type PlaybackSnapshot,
} from './playback-restore';
import { normalizePlaylistTrack, type RepeatMode } from './queue';
import { CDN_OPTIONS, type CdnPreference } from './cdn';
import { playlistSnapshots, sortPinnedPlaylists, stampPlaylistChanges } from './features/library/local/pinned';
import type { LyricSource } from './lyrics/providers';

/** 使用红糖云服应用 ID 隔离本地收藏，避免与宿主或其它小程序共用键空间。 */
export const storage = createMMKV({ id: htyf.appid });
export const readTrackMetadata = (bvid: string, cid?: number) =>
  parseTrackMetadata(storage.getString(metadataKey(bvid, cid)));

export function saveTrackMetadata(bvid: string, cid: number | undefined, metadata: TrackMetadata) {
  const value = parseTrackMetadata(JSON.stringify(metadata));

  if (!value) throw new Error('歌曲信息无效');
  storage.set(metadataKey(bvid, cid), JSON.stringify(value));
}

/** Apply user overrides at read time so remote refreshes do not erase edits. */
export function resolveTrackMetadata<T extends QueueTrack>(track: T): T {
  try {
    const metadata = readTrackMetadata(track.bvid, queueTrackCid(track));

    return metadata ? applyTrackMetadata(track, metadata) : track;
  } catch {
    return track;
  }
}

const resumeKey = (bvid: string, cid: number) => `player.resume.${bvid}.${cid}`;
export const readTrackResume = (bvid: string, cid: number) =>
  parseTrackResume(storage.getString(resumeKey(bvid, cid)));
export function saveTrackResume(
  bvid: string,
  cid: number,
  record: TrackResumeRecord,
) {
  if (validTrackResume(record))
    storage.set(resumeKey(bvid, cid), JSON.stringify(record));
}
export const clearTrackResume = (bvid: string, cid: number) =>
  storage.remove(resumeKey(bvid, cid));
export const readPlaybackSnapshot = () =>
  parsePlaybackSnapshot(storage.getString('player.snapshot'));
export const savePlaybackSnapshot = (value: PlaybackSnapshot) =>
  storage.set('player.snapshot', JSON.stringify(value));
export const clearPlaybackSnapshot = () => storage.remove('player.snapshot');
export type PlayerMode = 'music' | 'podcast';
export const readDefaultPlayerMode = (): PlayerMode =>
  storage.getString('player.defaultMode') === 'podcast' ? 'podcast' : 'music';
export const saveDefaultPlayerMode = (value: PlayerMode) =>
  storage.set('player.defaultMode', value);
export const readRestorePosition = () =>
  storage.getBoolean('player.restorePosition') ?? false;
export const saveRestorePosition = (value: boolean) =>
  storage.set('player.restorePosition', value);
export const readAutoplayOnStart = () =>
  storage.getBoolean('player.autoplayOnStart') ?? false;
export const saveAutoplayOnStart = (value: boolean) =>
  storage.set('player.autoplayOnStart', value);

const loudnessEnabledKey = 'player.loudnessEnabled';
const loudnessPrefix = 'player.loudness.';
const loudnessKey = (bvid: string, cid: number) => `${loudnessPrefix}${bvid}.${cid}`;
export const readLoudnessEnabled = () => storage.getBoolean(loudnessEnabledKey) ?? true;
export const saveLoudnessEnabled = (value: boolean) => storage.set(loudnessEnabledKey, value);
export const readTrackLoudness = (bvid: string, cid: number) => storage.getNumber(loudnessKey(bvid, cid));

export function saveTrackLoudness(bvid: string, cid: number, value: number) {
  if (/^BV[0-9a-zA-Z]+$/.test(bvid) && Number.isSafeInteger(cid) && cid > 0 && Number.isFinite(value))
    storage.set(loudnessKey(bvid, cid), value);
}

export function subscribeLoudness(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === loudnessEnabledKey || key.startsWith(loudnessPrefix)) onChange();
  });

  return () => listener.remove();
}

const simultaneousPlaybackKey = 'player.simultaneousPlayback';
export const readSimultaneousPlayback = () => storage.getBoolean(simultaneousPlaybackKey) ?? false;
export const saveSimultaneousPlayback = (value: boolean) => storage.set(simultaneousPlaybackKey, value);

export function subscribeSimultaneousPlayback(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === simultaneousPlaybackKey) onChange();
  });

  return () => listener.remove();
}

export function readDownloadParallelism(): 1 | 2 | 3 | 6 {
  const value = storage.getNumber('downloads.parallelism');
  return value === 2 || value === 3 || value === 6 ? value : 1;
}
export function saveDownloadParallelism(value: 1 | 2 | 3 | 6) {
  storage.set('downloads.parallelism', value);
}
const playerBackgroundKey = 'appearance.playerBackgroundStyle';
export type PlayerBackgroundStyle = 'fluid' | 'gradient';
export const readPlayerBackgroundStyle = (): PlayerBackgroundStyle =>
  storage.getString(playerBackgroundKey) === 'gradient' ? 'gradient' : 'fluid';
export const savePlayerBackgroundStyle = (value: PlayerBackgroundStyle) =>
  storage.set(playerBackgroundKey, value);
export function subscribePlayerBackgroundStyle(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === playerBackgroundKey) onChange();
  });
  return () => listener.remove();
}
const nowPlayingBarKey = 'appearance.nowPlayingBarStyle';
export type NowPlayingBarStyle = 'float' | 'bottom';
export const readNowPlayingBarStyle = (): NowPlayingBarStyle =>
  storage.getString(nowPlayingBarKey) === 'bottom' ? 'bottom' : 'float';
export const saveNowPlayingBarStyle = (value: NowPlayingBarStyle) =>
  storage.set(nowPlayingBarKey, value);
export function subscribeNowPlayingBarStyle(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === nowPlayingBarKey) onChange();
  });
  return () => listener.remove();
}
const pureWhiteKey = 'appearance.pureWhiteBackground';
export function readPureWhiteBackground(): boolean {
  return storage.getBoolean(pureWhiteKey) ?? false;
}
export function savePureWhiteBackground(value: boolean) {
  storage.set(pureWhiteKey, value);
}
export function subscribePureWhiteBackground(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === pureWhiteKey) onChange();
  });
  return () => listener.remove();
}
export const readExpandMultiPageOnSync = () =>
  storage.getBoolean('sync.expandMultiPage');
export const saveExpandMultiPageOnSync = (value: boolean) =>
  storage.set('sync.expandMultiPage', value);
export type StartupScreen = 'home' | 'library';
export function readStartupScreen(): StartupScreen {
  return storage.getString('startup_screen') === 'library' ? 'library' : 'home';
}
export function saveStartupScreen(screen: StartupScreen) {
  storage.set('startup_screen', screen);
}
export function readCdnPreference(): CdnPreference {
  const value = storage.getString('player.cdn');
  return CDN_OPTIONS.find(option => option.id === value)?.id ?? 'auto';
}
export function saveCdnPreference(value: CdnPreference) {
  storage.set('player.cdn', value);
}
const favoritesKey = 'library.favorites';
export const readVerbatimLyrics = () =>
  storage.getBoolean('lyrics.verbatim') ?? true;
export const saveVerbatimLyrics = (value: boolean) =>
  storage.set('lyrics.verbatim', value);
export const readOldSchoolLyrics = () =>
  storage.getBoolean('lyrics.oldSchool') ?? false;
export const saveOldSchoolLyrics = (value: boolean) =>
  storage.set('lyrics.oldSchool', value);
export function subscribeLyricAppearance(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === 'lyrics.verbatim' || key === 'lyrics.oldSchool') onChange();
  });
  return () => listener.remove();
}

export function readLyricSource(): LyricSource {
  const source = storage.getString('lyrics.source');
  return source === 'netease' || source === 'qqmusic' || source === 'kugou'
    ? source
    : 'auto';
}

export function saveLyricSource(source: LyricSource) {
  storage.set('lyrics.source', source);
}

function readStoredFavorites(): VideoResult[] {
  try {
    const items: unknown = JSON.parse(storage.getString(favoritesKey) ?? '[]');
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function readFavorites(): VideoResult[] {
  return readStoredFavorites().map(resolveTrackMetadata);
}

export function toggleFavorite(video: VideoResult) {
  const items = readStoredFavorites();
  const next = items.some(item => item.bvid === video.bvid)
    ? items.filter(item => item.bvid !== video.bvid)
    : [...items, video];
  storage.set(favoritesKey, JSON.stringify(next));
  return next.map(resolveTrackMetadata);
}

const searchHistoryKey = 'search.history';

/** 返回最近搜索词，按最近使用顺序排列。 */
export function readSearchHistory(): string[] {
  try {
    const items: unknown = JSON.parse(
      storage.getString(searchHistoryKey) ?? '[]',
    );
    return Array.isArray(items)
      ? items.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

/** 保存去重后的搜索历史，匹配原应用的大小写不敏感规则。 */
export function saveSearchHistory(items: string[]) {
  storage.set(searchHistoryKey, JSON.stringify(items));
}

/** 读取循环模式，并兼容旧版本保存的单曲循环开关。 */
export function readRepeatMode(): RepeatMode {
  const value = storage.getString('player.repeatMode');
  if (value === 'off' || value === 'track' || value === 'queue') return value;
  return storage.getBoolean('player.repeatTrack') ? 'track' : 'off';
}

/** 保存循环模式，供播放器重新挂载时恢复。 */
export function saveRepeatMode(mode: RepeatMode) {
  storage.set('player.repeatMode', mode);
}

/** 小程序本地歌单；曲目以 BV 号去重并保持添加顺序。 */
export interface LocalPlaylist {
  id: string;
  title: string;
  description?: string;
  coverUrl?: string;
  isPinned?: boolean;
  updatedAt?: number;
  lastSyncedAt?: number;
  remoteAuthor?: { name: string; mid?: number };
  tracks: VideoResult[];
  playerPreference?: import('./features/player/utils/playerPreference').PlayerPreference;
  remoteSource?: {
    type: 'favorite' | 'collection' | 'series' | 'multi_page';
    id: number;
  };
  /** 动态歌单保存源 ID，而非复制歌曲；顺序即合并优先级。 */
  sourceIds?: string[];
  shareId?: string;
  shareRole?: import('./shared/api').ShareRole;
  shareAccountId?: string;
  shareUpdatedAt?: number;
}

export function readBBPlayerSession(): import('./shared/api').Session | null {
  try {
    const value = JSON.parse(
      storage.getString('bbplayer.session') ?? 'null',
    ) as import('./shared/api').Session | null;
    return value &&
      typeof value.token === 'string' &&
      typeof value.account?.id === 'string' &&
      typeof value.account?.username === 'string' &&
      typeof value.account?.name === 'string'
      ? value
      : null;
  } catch {
    return null;
  }
}
export function saveBBPlayerSession(
  session: import('./shared/api').Session | null,
) {
  if (session) storage.set('bbplayer.session', JSON.stringify(session));
  else storage.remove('bbplayer.session');
}

const playlistsKey = 'library.playlists';
const pendingTitlesKey = 'shared.pendingTitles';
const pendingRemovalsKey = 'shared.pendingRemovals';
const pendingAdditionsKey = 'shared.pendingAdditions';
const pendingReordersKey = 'shared.pendingReorders';
const lastSharedOperationKey = 'shared.lastOperationAt';

function nextSharedOperationAt() {
  const prior = Math.max(storage.getNumber(lastSharedOperationKey) ?? 0,
    ...readPendingSharedAdditions().map(item => item.operationAt),
    ...readPendingSharedRemovals().map(item => item.operationAt),
    ...readPendingSharedReorders().map(item => item.operationAt));
  const next = Math.max(Date.now(), prior + 1);
  storage.set(lastSharedOperationKey, next);
  return next;
}

export function readPendingSharedReorders(): PendingSharedReorder[] {
  try {
    const data: unknown = JSON.parse(storage.getString(pendingReordersKey) ?? '[]');
    return Array.isArray(data) ? data.filter((item): item is PendingSharedReorder =>
      item && typeof item.id === 'string' && typeof item.accountId === 'string' && typeof item.shareId === 'string' &&
      Number.isSafeInteger(item.operationAt) && item.operationAt > 0 && typeof item.sourceKey === 'string' &&
      typeof item.targetKey === 'string' && (item.placement === 'before' || item.placement === 'after') &&
      Array.isArray(item.orderedKeys) && item.orderedKeys.every((key: unknown) => typeof key === 'string') && new Set(item.orderedKeys).size === item.orderedKeys.length,
    ) : [];
  } catch { return []; }
}

export function queueSharedReorder(accountId: string, shareId: string, sourceKey: string, targetKey: string, placement: 'before' | 'after', orderedKeys: string[]) {
  const operationAt = nextSharedOperationAt();
  const item: PendingSharedReorder = { id: `${operationAt}-${Math.random().toString(36).slice(2)}`, accountId, shareId, operationAt, sourceKey, targetKey, placement, orderedKeys };
  storage.set(pendingReordersKey, JSON.stringify([...readPendingSharedReorders(), item]));
}

export function acknowledgeSharedReorder(sent: PendingSharedReorder) {
  storage.set(pendingReordersKey, JSON.stringify(readPendingSharedReorders().filter(item => item.id !== sent.id || item.accountId !== sent.accountId || item.shareId !== sent.shareId)));
}

export function discardSharedReorders(accountId: string, shareId: string) {
  storage.set(pendingReordersKey, JSON.stringify(readPendingSharedReorders().filter(item => item.accountId !== accountId || item.shareId !== shareId)));
}

export function readPendingSharedAdditions(): PendingSharedAddition[] {
  try {
    const data: unknown = JSON.parse(storage.getString(pendingAdditionsKey) ?? '[]');
    return Array.isArray(data) ? data.filter((item): item is PendingSharedAddition =>
      item && typeof item.id === 'string' && typeof item.accountId === 'string' && typeof item.shareId === 'string' &&
      Number.isSafeInteger(item.operationAt) && item.operationAt > 0 && Array.isArray(item.tracks) && item.tracks.length > 0 &&
      item.tracks.every((track: VideoResult) => typeof track?.bvid === 'string' && typeof track.title === 'string' && typeof track.author === 'string'),
    ) : [];
  } catch { return []; }
}

export function queueSharedAddition(accountId: string, shareId: string, tracks: VideoResult[]) {
  if (!tracks.length) return;
  makeSharedTracks(tracks); // 校验后才持久化，避免无效操作永久阻塞队列。
  const operationAt = nextSharedOperationAt();
  const item: PendingSharedAddition = { id: `${operationAt}-${Math.random().toString(36).slice(2)}`, accountId, shareId, operationAt, tracks };
  storage.set(pendingAdditionsKey, JSON.stringify([...readPendingSharedAdditions(), item]));
}

export function acknowledgeSharedAddition(sent: PendingSharedAddition) {
  storage.set(pendingAdditionsKey, JSON.stringify(acknowledgeAddition(readPendingSharedAdditions(), sent)));
}

export function discardSharedAdditions(accountId: string, shareId: string) {
  storage.set(pendingAdditionsKey, JSON.stringify(readPendingSharedAdditions().filter(item => item.accountId !== accountId || item.shareId !== shareId)));
}

export function readPendingSharedRemovals(): PendingSharedRemoval[] {
  try {
    const data: unknown = JSON.parse(storage.getString(pendingRemovalsKey) ?? '[]');
    return Array.isArray(data) ? data.filter((item): item is PendingSharedRemoval =>
      item && typeof item.id === 'string' && typeof item.accountId === 'string' && typeof item.shareId === 'string' &&
      Number.isSafeInteger(item.operationAt) && item.operationAt > 0 && Array.isArray(item.tracks) && item.tracks.length > 0 &&
      item.tracks.every((track: VideoResult) => typeof track?.bvid === 'string' && typeof track.title === 'string' && typeof track.author === 'string'),
    ) : [];
  } catch {
    return [];
  }
}

export function queueSharedRemoval(accountId: string, shareId: string, tracks: VideoResult[]) {
  if (!tracks.length) return;
  const operationAt = nextSharedOperationAt();
  const item: PendingSharedRemoval = { id: `${operationAt}-${Math.random().toString(36).slice(2)}`, accountId, shareId, operationAt, tracks };
  storage.set(pendingRemovalsKey, JSON.stringify([...readPendingSharedRemovals(), item]));
}

export function acknowledgeSharedRemoval(sent: PendingSharedRemoval) {
  storage.set(pendingRemovalsKey, JSON.stringify(acknowledgeRemoval(readPendingSharedRemovals(), sent)));
}

export function discardSharedRemovals(accountId: string, shareId: string) {
  storage.set(pendingRemovalsKey, JSON.stringify(readPendingSharedRemovals().filter(item => item.accountId !== accountId || item.shareId !== shareId)));
}

export function readPendingSharedTitles(): PendingSharedTitle[] {
  try {
    const data: unknown = JSON.parse(storage.getString(pendingTitlesKey) ?? '[]');
    return Array.isArray(data) ? data.filter((item): item is PendingSharedTitle =>
      item && typeof item.id === 'string' && typeof item.accountId === 'string' &&
      typeof item.shareId === 'string' && typeof item.title === 'string' && !!item.title.trim() &&
      (item.description === undefined || typeof item.description === 'string') &&
      (item.coverUrl === undefined || typeof item.coverUrl === 'string'),
    ) : [];
  } catch {
    return [];
  }
}

export function queueSharedTitle(accountId: string, shareId: string, title: string, description?: string, coverUrl?: string) {
  const item: PendingSharedTitle = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, accountId, shareId, title, description, coverUrl };
  storage.set(pendingTitlesKey, JSON.stringify(queueTitle(readPendingSharedTitles(), item)));
}

export function acknowledgeSharedTitle(sent: PendingSharedTitle) {
  storage.set(pendingTitlesKey, JSON.stringify(acknowledgeTitle(readPendingSharedTitles(), sent)));
}

export function discardSharedTitle(accountId: string, shareId: string) {
  storage.set(pendingTitlesKey, JSON.stringify(readPendingSharedTitles().filter(item => item.accountId !== accountId || item.shareId !== shareId)));
}

const sharedFailuresKey = 'shared.failures';
export const sharedRetryKey = 'shared.retry';

/** 失败记录与待同步队列分开保存，读取时过滤已经取消或确认的操作。 */
export function readSharedSyncFailures(): SharedSyncFailure[] {
  try {
    const parsed: unknown = JSON.parse(storage.getString(sharedFailuresKey) ?? '[]');

    const failures: SharedSyncFailure[] = Array.isArray(parsed) ? parsed.filter((item): item is SharedSyncFailure =>
      // This is the storage boundary: validate the untrusted persisted values before using them.
      // oxlint-disable-next-line anti-slop/no-runtime-typeof
      item && typeof item.id === 'string' && typeof item.accountId === 'string' && typeof item.shareId === 'string' &&
      ['title', 'add', 'remove', 'reorder'].includes(item.kind) && Number.isFinite(item.operationAt)) : [];

    const pending = [
      ...readPendingSharedTitles().map(item => ({ ...item, kind: 'title' as const })),
      ...readPendingSharedAdditions().map(item => ({ ...item, kind: 'add' as const })),
      ...readPendingSharedRemovals().map(item => ({ ...item, kind: 'remove' as const })),
      ...readPendingSharedReorders().map(item => ({ ...item, kind: 'reorder' as const })),
    ];

    return activeSyncFailures(failures, pending);
  } catch { return []; }
}

export function recordSharedSyncFailure(failure: SharedSyncFailure) {
  const current = readSharedSyncFailures();

  storage.set(sharedFailuresKey, JSON.stringify(putSyncFailure(current, failure)));
}

export function retrySharedSyncFailures(accountId: string, shareId?: string) {
  const failures = readSharedSyncFailures();

  storage.set(sharedFailuresKey, JSON.stringify(failures.filter(item => item.accountId !== accountId || (shareId !== undefined && item.shareId !== shareId))));
  // 触发前台工作器；原有队列和其操作时间保持不变。
  storage.set(sharedRetryKey, `${Date.now()}-${Math.random()}`);
}

export function subscribeSharedSyncFailures(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === sharedFailuresKey || key === pendingTitlesKey || key === pendingRemovalsKey || key === pendingAdditionsKey || key === pendingReordersKey || key === 'bbplayer.session') onChange();
  });

  return () => listener.remove();
}

export function subscribePlaylists(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === playlistsKey || key === pendingTitlesKey || key === pendingRemovalsKey || key === pendingAdditionsKey || key === pendingReordersKey || key === 'bbplayer.session' || key.startsWith('track.metadata.')) onChange();
  });
  return () => listener.remove();
}

function readStoredPlaylists(strict = false): LocalPlaylist[] {
  try {
    let data: unknown;
    try {
      data = JSON.parse(storage.getString(playlistsKey) ?? '[]');
    } catch {
      throw new Error('歌单数据损坏，无法保存，请从备份恢复');
    }
    if (!Array.isArray(data)) throw new Error('歌单数据格式无效');
    const playlists = data.filter(
      (item): item is LocalPlaylist =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        (item.isPinned === undefined || typeof item.isPinned === 'boolean') &&
        (item.updatedAt === undefined || (Number.isSafeInteger(item.updatedAt) && item.updatedAt >= 0)) &&
        (item.sourceIds === undefined ||
          (Array.isArray(item.sourceIds) &&
            item.sourceIds.every((id: unknown) => typeof id === 'string'))) &&
        Array.isArray(item.tracks),
    );
    if (strict && playlists.length !== data.length) throw new Error('歌单数据包含损坏记录，无法保存');
    return playlists.map(item => {
      const tracks = item.tracks.filter(track => track && typeof track.bvid === 'string' && typeof track.title === 'string' && typeof track.author === 'string');
      if (strict && tracks.length !== item.tracks.length) throw new Error('歌单包含损坏曲目，无法保存');
      return { ...item, tracks: tracks.map(normalizePlaylistTrack) };
    });
  } catch (error) {
    if (strict) throw error;
    return [];
  }
}

export function readPlaylists(): LocalPlaylist[] {
  const pending = readPendingSharedTitles();
  const removals = readPendingSharedRemovals();
  const additions = readPendingSharedAdditions();
  const reorders = readPendingSharedReorders();
  return sortPinnedPlaylists(expandDynamicPlaylists(
    applyPendingTracks(applyPendingTitles(readStoredPlaylists(), pending), additions, removals, reorders),
    readBBPlayerSession()?.account.id,
  )).map(playlist => ({ ...playlist, tracks: playlist.tracks.map(resolveTrackMetadata) }));
}

/** 每次修改读取最新值后一次写入，避免页面持有旧歌单覆盖其他操作。 */
export function updatePlaylists(
  update: (items: LocalPlaylist[]) => LocalPlaylist[],
) {
  const pending = readPendingSharedTitles();
  const removals = readPendingSharedRemovals();
  const additions = readPendingSharedAdditions();
  const reorders = readPendingSharedReorders();
  const overlay = (items: LocalPlaylist[]) => applyPendingTracks(applyPendingTitles(items, pending), additions, removals, reorders);
  const previous = overlay(readStoredPlaylists(true));
  const snapshots = playlistSnapshots(previous);
  const items = overlay(stampPlaylistChanges(update(previous), snapshots, Date.now()));
  storage.set(playlistsKey, JSON.stringify(items));
  return sortPinnedPlaylists(expandDynamicPlaylists(items, readBBPlayerSession()?.account.id));
}

/** 保存及恢复随机播放偏好。 */
export function readShuffle(): boolean {
  return storage.getBoolean('player.shuffle') ?? false;
}

export function saveShuffle(enabled: boolean) {
  storage.set('player.shuffle', enabled);
}

/** 按视频保存用户编辑的原文和翻译歌词。 */
export function readLyrics(bvid: string): {
  lrc: string;
  tlyric: string;
  romalrc: string;
  offset: number;
  manualSkip?: boolean;
} {
  try {
    const data: unknown = JSON.parse(
      storage.getString(`lyrics.${bvid}`) ?? '{}',
    );
    if (data && typeof data === 'object') {
      const value = data as {
        lrc?: unknown;
        tlyric?: unknown;
        romalrc?: unknown;
        offset?: unknown;
        manualSkip?: unknown;
      };
      return {
        manualSkip: value.manualSkip === true,
        lrc: typeof value.lrc === 'string' ? value.lrc : '',
        tlyric: typeof value.tlyric === 'string' ? value.tlyric : '',
        romalrc: typeof value.romalrc === 'string' ? value.romalrc : '',
        offset:
          typeof value.offset === 'number' && Number.isFinite(value.offset)
            ? value.offset
            : 0,
      };
    }
  } catch {
    // 无法读取歌词时保留可编辑的空状态。
  }
  return { lrc: '', tlyric: '', romalrc: '', offset: 0 };
}

export function saveLyrics(
  bvid: string,
  lyrics: { lrc: string; tlyric: string; romalrc: string; offset: number; manualSkip?: boolean },
) {
  storage.set(`lyrics.${bvid}`, JSON.stringify(lyrics));
}

/** B 站登录凭据保存在该小程序的 MMKV 命名空间内。 */
export function readBilibiliCookie(): string {
  return storage.getString('bilibili.cookie') ?? '';
}

export function subscribeBilibiliCookie(onChange: () => void) {
  const listener = storage.addOnValueChangedListener(key => {
    if (key === 'bilibili.cookie') onChange();
  });

  return () => listener.remove();
}

export function writeBilibiliCookie(cookie: string) {
  if (cookie) storage.set('bilibili.cookie', cookie);
  else storage.remove('bilibili.cookie');
}

/** 播放历史按会话追加，时间戳为毫秒。 */
function readStoredPlayHistory(): import('./history').PlayRecord[] {
  try {
    const data: unknown = JSON.parse(
      storage.getString('player.history') ?? '[]',
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function readPlayHistory(): import('./history').PlayRecord[] {
  return readStoredPlayHistory().map(record => {
    if (!record || !record.video || typeof record.video !== 'object') return record;

    return { ...record, video: resolveTrackMetadata({ ...record.video, cid: record.cid }) };
  });
}

export function appendPlayHistory(record: import('./history').PlayRecord) {
  const history = readStoredPlayHistory();
  if (record.id && history.some(item => item.id === record.id)) return;
  storage.set('player.history', JSON.stringify([...history, record]));
}

/** 持久检查点使用独立键，完成时根据会话 ID 防止重复追加。 */
export function readPendingPlaySession():
  import('./history').PendingPlaySession | null {
  try {
    const value: unknown = JSON.parse(
      storage.getString('player.pendingSession') ?? 'null',
    );
    if (!value || typeof value !== 'object') return null;
    const session = value as import('./history').PendingPlaySession;
    if (
      typeof session.id !== 'string' ||
      typeof session.video?.bvid !== 'string' ||
      !Number.isFinite(session.cid) ||
      !Number.isFinite(session.position) ||
      !Number.isFinite(session.duration) ||
      !Number.isFinite(session.updatedAt)
    )
      return null;
    return session;
  } catch {
    return null;
  }
}

export function writePendingPlaySession(
  session: import('./history').PendingPlaySession,
) {
  storage.set('player.pendingSession', JSON.stringify(session));
}

export function clearPendingPlaySession() {
  storage.remove('player.pendingSession');
}

/** 是否向 B 站同步播放记录，默认与原版一致为关闭。 */
export function readSendPlayHistory(): boolean {
  return storage.getBoolean('bilibili.sendPlayHistory') ?? false;
}

export function saveSendPlayHistory(enabled: boolean) {
  storage.set('bilibili.sendPlayHistory', enabled);
}

/** 保存下一首请求的 B 站音质，默认高品。 */
export function readAudioQuality(): AudioQuality {
  const quality = storage.getNumber('player.audioQuality');

  return quality === 30216 || quality === 30232 || quality === 30280 || quality === 30251 || quality === 30250
    ? quality
    : 30280;
}

export function saveAudioQuality(quality: AudioQuality) {
  storage.set('player.audioQuality', quality);
}
