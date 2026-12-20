import { parseTrackResume } from '../track-resume.ts';
import { parseTrackMetadata } from '../track-metadata.ts';

export type BackupValue = string | number | boolean;
export interface Backup {
  format: 'bbplayer-htyf';
  version: 1;
  exportedAt: string;
  values: Record<string, BackupValue>;
}

export interface KeyValueStore {
  getAllKeys(): string[];
  getString(key: string): string | undefined;
  getNumber(key: string): number | undefined;
  getBoolean(key: string): boolean | undefined;
  set(key: string, value: BackupValue): void;
  remove(key: string): unknown;
}

const scalarTypes: Record<string, 'string' | 'number' | 'boolean'> = {
  'library.favorites': 'string',
  'library.playlists': 'string',
  'search.history': 'string',
  'player.history': 'string',
  'player.repeatMode': 'string',
  'player.repeatTrack': 'boolean',
  'player.shuffle': 'boolean',
  'player.defaultMode': 'string',
  'player.podcastSubtitleLanguage': 'string',
  'player.resumeBackup': 'boolean',
  'player.restorePosition': 'boolean',
  'player.autoplayOnStart': 'boolean',
  'player.audioQuality': 'number',
  'player.loudnessEnabled': 'boolean',
  'player.loudnessBackup': 'boolean',
  'player.simultaneousPlayback': 'boolean',
  'player.simultaneousBackup': 'boolean',
  'track.metadataBackup': 'boolean',
  'diagnostics.debug': 'boolean',
  'downloads.parallelism': 'number',
  'playlist.ignoreReplaceAlert': 'boolean',
  'playlist.replaceAlertBackup': 'boolean',
  'sync.expandMultiPage': 'boolean',
  'player.cdn': 'string',
  startup_screen: 'string',
  'appearance.pureWhiteBackground': 'boolean',
  'appearance.nowPlayingBarStyle': 'string',
  'appearance.playerBackgroundStyle': 'string',
  'lyrics.source': 'string',
  'lyrics.verbatim': 'boolean',
  'lyrics.oldSchool': 'boolean',
  'bilibili.sendPlayHistory': 'boolean',
};
const lyricKey = /^lyrics\.BV[0-9a-zA-Z]+(?:\.\d+)?$/;
const resumeKey = /^player\.resume\.BV[0-9a-zA-Z]+\.[1-9]\d*$/;
const loudnessKey = /^player\.loudness\.BV[0-9a-zA-Z]+\.[1-9]\d*$/;
const metadataKey = /^track\.metadata\.BV[0-9a-zA-Z]+\.(?:[1-9]\d*|video)$/;

function expectedType(key: string) {
  return Object.hasOwn(scalarTypes, key)
    ? scalarTypes[key]
    : loudnessKey.test(key)
      ? 'number'
      : lyricKey.test(key) || resumeKey.test(key) || metadataKey.test(key)
        ? 'string'
        : undefined;
}

function validVideo(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const video = value as Record<string, unknown>;
  return (
    typeof video.bvid === 'string' &&
    /^BV[0-9a-zA-Z]+$/.test(video.bvid) &&
    typeof video.title === 'string' &&
    typeof video.author === 'string' &&
    (video.mainTrackTitle === undefined || typeof video.mainTrackTitle === 'string') &&
    (video.unavailable === undefined || video.unavailable === true || video.unavailable === false)
  );
}
function validateContents(key: string, value: BackupValue) {
  if (typeof value !== expectedType(key))
    throw new Error(`备份字段 ${key} 类型无效`);
  if (typeof value === 'number' && !Number.isFinite(value))
    throw new Error(`备份字段 ${key} 无效`);
  if (
    key === 'player.defaultMode' &&
    !['music', 'podcast'].includes(value as string)
  )
    throw new Error('备份播放器模式无效');
  if (
    key === 'appearance.nowPlayingBarStyle' &&
    !['float', 'bottom'].includes(value as string)
  )
    throw new Error('备份播放条样式无效');
  if (
    key === 'appearance.playerBackgroundStyle' &&
    !['fluid', 'gradient'].includes(value as string)
  )
    throw new Error('备份播放器背景样式无效');
  if (
    key === 'startup_screen' &&
    !['home', 'library'].includes(value as string)
  )
    throw new Error('备份启动页设置无效');
  if (
    key === 'downloads.parallelism' &&
    ![1, 2, 3, 6].includes(value as number)
  )
    throw new Error('备份下载数量设置无效');
  if (
    key === 'player.audioQuality' &&
    ![30216, 30232, 30280, 30251, 30250].includes(value as number)
  )
    throw new Error('备份音质设置无效');
  if (
    key === 'player.repeatMode' &&
    !['off', 'track', 'queue'].includes(value as string)
  )
    throw new Error('备份循环设置无效');
  if (
    key === 'player.cdn' &&
    !['auto', 'ali', 'tencent', 'huawei', 'akamai'].includes(value as string)
  )
    throw new Error('备份 CDN 设置无效');
  if (
    key === 'lyrics.source' &&
    !['auto', 'netease', 'qqmusic', 'kugou'].includes(value as string)
  )
    throw new Error('备份歌词源无效');
  if (
    resumeKey.test(key) &&
    (typeof value !== 'string' || !parseTrackResume(value))
  )
    throw new Error('备份续播断点无效');
  if (metadataKey.test(key) && (typeof value !== 'string' || !parseTrackMetadata(value)))
    throw new Error('备份歌曲信息无效');
  if (typeof value !== 'string') return;
  if (
    [
      'library.favorites',
      'library.playlists',
      'search.history',
      'player.history',
    ].includes(key) ||
    lyricKey.test(key)
  ) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new Error(`备份字段 ${key} 不是有效数据`);
    }
    if (lyricKey.test(key)) {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
        throw new Error('备份歌词无效');
      const lyric = parsed as Record<string, unknown>;
      if (
        typeof lyric.lrc !== 'string' ||
        (lyric.tlyric !== undefined && typeof lyric.tlyric !== 'string') ||
        (lyric.romalrc !== undefined && typeof lyric.romalrc !== 'string') ||
        (lyric.manualSkip !== undefined && typeof lyric.manualSkip !== 'boolean') ||
        (lyric.offset !== undefined &&
          (typeof lyric.offset !== 'number' || !Number.isFinite(lyric.offset)))
      )
        throw new Error('备份歌词内容无效');
    } else {
      if (!Array.isArray(parsed)) throw new Error(`备份字段 ${key} 格式无效`);
      if (
        key === 'search.history' &&
        !parsed.every(item => typeof item === 'string')
      )
        throw new Error('备份搜索历史无效');
      if (key === 'library.favorites' && !parsed.every(validVideo))
        throw new Error('备份收藏无效');
      if (
        key === 'library.playlists' &&
        !parsed.every(
          item =>
            item &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            (item.description === undefined || typeof item.description === 'string') &&
            (item.coverUrl === undefined || typeof item.coverUrl === 'string') &&
            (item.isPinned === undefined || typeof item.isPinned === 'boolean') &&
            (item.updatedAt === undefined || (Number.isSafeInteger(item.updatedAt) && item.updatedAt >= 0)) &&
            (item.lastSyncedAt === undefined || (Number.isSafeInteger(item.lastSyncedAt) && item.lastSyncedAt >= 0)) &&
            (item.remoteAuthor === undefined || (item.remoteAuthor && typeof item.remoteAuthor === 'object' && typeof item.remoteAuthor.name === 'string' && (item.remoteAuthor.mid === undefined || (Number.isSafeInteger(item.remoteAuthor.mid) && item.remoteAuthor.mid > 0)))) &&
            (item.remoteSource === undefined ||
              (item.remoteSource &&
                ['favorite', 'collection', 'series', 'multi_page'].includes(
                  item.remoteSource.type,
                ) &&
                Number.isSafeInteger(item.remoteSource.id) &&
                item.remoteSource.id > 0 &&
                (item.remoteSource.type !== 'multi_page' ||
                  item.remoteSource.id < 2251799813685248))) &&
            (item.playerPreference === undefined ||
              ['inherit', 'music', 'podcast'].includes(
                item.playerPreference,
              )) &&
            (item.sourceIds === undefined ||
              (Array.isArray(item.sourceIds) &&
                item.sourceIds.every((id: unknown) => typeof id === 'string') &&
                new Set(item.sourceIds).size === item.sourceIds.length &&
                !item.sourceIds.includes(item.id))) &&
            Array.isArray(item.tracks) &&
            item.tracks.every(validVideo),
        )
      )
        throw new Error('备份歌单无效');
      if (
        key === 'player.history' &&
        !parsed.every(
          item =>
            item &&
            validVideo(item.video) &&
            Number.isFinite(item.cid) &&
            Number.isFinite(item.startTime) &&
            Number.isFinite(item.durationPlayed) &&
            typeof item.completed === 'boolean',
        )
      )
        throw new Error('备份播放历史无效');
    }
  }
}

export function parseBackup(input: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(input);
  } catch {
    throw new Error('无法解析小程序备份文件；原版 ZIP 备份暂不支持');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('备份格式无效');
  const data = raw as Partial<Backup>;
  if (
    data.format !== 'bbplayer-htyf' ||
    data.version !== 1 ||
    typeof data.exportedAt !== 'string' ||
    Number.isNaN(Date.parse(data.exportedAt)) ||
    !data.values ||
    typeof data.values !== 'object' ||
    Array.isArray(data.values)
  )
    throw new Error('不支持的备份格式或版本');
  for (const [key, value] of Object.entries(data.values)) {
    if (!expectedType(key)) throw new Error(`备份包含不支持的字段 ${key}`);
    validateContents(key, value);
  }
  return data as Backup;
}

function readValue(store: KeyValueStore, key: string): BackupValue | undefined {
  switch (expectedType(key)) {
    case 'string':
      return store.getString(key);
    case 'number':
      return store.getNumber(key);
    case 'boolean':
      return store.getBoolean(key);
  }
}

export function createBackup(store: KeyValueStore, date = new Date()): Backup {
  const values: Record<string, BackupValue> = Object.create(null);
  for (const key of store.getAllKeys()) {
    if (!expectedType(key)) continue;
    const value = readValue(store, key);
    if (value !== undefined) {
      validateContents(key, value);
      values[key] = value;
    }
  }
  values['player.resumeBackup'] = true;
  values['player.loudnessBackup'] = true;
  values['player.simultaneousBackup'] = true;
  values['track.metadataBackup'] = true;
  values['playlist.replaceAlertBackup'] = true;
  return {
    format: 'bbplayer-htyf',
    version: 1,
    exportedAt: date.toISOString(),
    values,
  };
}

/** 先完整校验，再替换受支持的键；写入异常时恢复原值。 */
export function restoreBackup(store: KeyValueStore, backup: Backup) {
  const valid = parseBackup(JSON.stringify(backup));
  const previous = createBackup(store);
  // 原版恢复数据库时清空待同步操作，防止旧编辑被重放到恢复后的歌单。
  const queueKeys = ['shared.pendingTitles', 'shared.pendingAdditions', 'shared.pendingRemovals', 'shared.pendingReorders'];
  const previousQueues = new Map(queueKeys.map(key => [key, store.getString(key)]));
  const keys = new Set([
    ...Object.keys(previous.values),
    ...Object.keys(valid.values),
  ]);
  // 旧版本不包含断点清单，不能把它当作空清单删除已有进度。
  if (valid.values['player.resumeBackup'] !== true) {
    for (const key of keys) if (resumeKey.test(key)) keys.delete(key);
  }

  if (valid.values['player.loudnessBackup'] !== true) {
    for (const key of keys) if (loudnessKey.test(key) || key === 'player.loudnessEnabled') keys.delete(key);
  }

  if (valid.values['player.simultaneousBackup'] !== true) keys.delete('player.simultaneousPlayback');

  if (valid.values['playlist.replaceAlertBackup'] !== true) keys.delete('playlist.ignoreReplaceAlert');

  // Backups made before metadata support do not describe these edits.
  if (valid.values['track.metadataBackup'] !== true) {
    for (const key of keys) if (metadataKey.test(key)) keys.delete(key);
  }

  try {
    for (const key of keys) {
      if (Object.hasOwn(valid.values, key)) store.set(key, valid.values[key]);
      else store.remove(key);
    }
    for (const key of queueKeys) store.remove(key);
  } catch (error) {
    for (const key of keys) {
      if (Object.hasOwn(previous.values, key))
        store.set(key, previous.values[key]);
      else store.remove(key);
    }
    for (const [key, value] of previousQueues) {
      if (value === undefined) store.remove(key);
      else store.set(key, value);
    }
    throw error;
  }
}
