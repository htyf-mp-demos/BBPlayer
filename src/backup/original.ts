import JSZip from 'jszip';
import initSqlJs from 'sql.js/dist/sql-asm.js';
import type { VideoResult } from '../bilibili';
import type { PlayRecord } from '../history';
import type { LocalPlaylist } from '../storage';
import type { AudioQuality } from '../audio-quality';
import type { CdnPreference } from '../cdn';
import { createBackup, restoreBackup, type KeyValueStore } from './format.ts';

export interface OriginalImport {
  exportedAt: string;
  playlists: LocalPlaylist[];
  history: PlayRecord[];
  skippedTracks: number;
  skippedHistory: number;
  snapshotPlaylists: number;
  dynamicPlaylists: number;
  skippedDynamicSources: number;
  lyricSource?: 'auto' | 'netease' | 'qqmusic' | 'kugou';
  sendPlayHistory?: boolean;
  startupScreen?: 'home' | 'library';
  pureWhiteBackground?: boolean;
  nowPlayingBarStyle?: 'float' | 'bottom';
  playerBackgroundStyle?: 'fluid' | 'gradient';
  downloadParallelism?: 1 | 2 | 3 | 6;
  expandMultiPageOnSync?: boolean;
  defaultPlayerMode?: 'music' | 'podcast';
  podcastSubtitleLanguage?: string;
  restorePosition?: boolean;
  autoplayOnStart?: boolean;
  loudnessEnabled?: boolean;
  simultaneousPlayback?: boolean;
  debugLogging?: boolean;
  loudness?: { bvid: string; cid: number; measured: number }[];
  verbatimLyrics?: boolean;
  oldSchoolLyrics?: boolean;
  audioQuality?: AudioQuality;
  cdnPreference?: CdnPreference;
}

type Row = Record<string, string | number | null | Uint8Array>;
const maximumDatabase = 50 * 1024 * 1024;

/** 读取原版 v2 ZIP 快照，不执行来源数据库中的 SQL 或触碰现有数据。 */
export async function readOriginalBackup(
  bytes: Uint8Array,
): Promise<OriginalImport> {
  const archive = await JSZip.loadAsync(bytes);
  const names = Object.keys(archive.files);
  if (
    names.length !== 2 ||
    !archive.file('manifest.json') ||
    !archive.file('database.db')
  )
    throw new Error('原版备份缺少清单或数据库，或包含意外文件');
  const manifestFile = archive.file('manifest.json')!;
  const databaseFile = archive.file('database.db')!;
  for (const [entry, max] of [
    [manifestFile, 1024 * 1024],
    [databaseFile, maximumDatabase],
  ] as const) {
    const size = (entry as unknown as { _data?: { uncompressedSize?: number } })
      ._data?.uncompressedSize;
    if (!Number.isSafeInteger(size) || size! < 0 || size! > max)
      throw new Error('备份解压后的文件过大或大小无效');
  }
  const manifest = JSON.parse(await manifestFile.async('string')) as {
    version?: number;
    exportedAt?: string;
    mmkv?: { 'app-storage'?: string; startup_screen?: unknown };
    orpheus?: { playerQueue?: Record<string, unknown>; loudness?: unknown };
  };
  if (
    manifest.version !== 2 ||
    typeof manifest.exportedAt !== 'string' ||
    Number.isNaN(Date.parse(manifest.exportedAt))
  )
    throw new Error('只支持有效的原版 v2 备份');
  const databaseBytes = await databaseFile.async('uint8array');
  if (databaseBytes.byteLength > maximumDatabase)
    throw new Error('备份数据库过大');
  const SQL = await initSqlJs();
  const db = new SQL.Database(databaseBytes);
  const rows = (sql: string): Row[] => {
    const result = db.exec(sql)[0];
    return result
      ? result.values.map(values =>
          Object.fromEntries(
            result.columns.map((key, index) => [key, values[index]]),
          ),
        )
      : [];
  };
  try {
    if (rows('PRAGMA quick_check')[0]?.quick_check !== 'ok')
      throw new Error('备份数据库损坏');
    const playlistColumns = new Set(
      rows('PRAGMA table_info(playlists)').map(row => row.name),
    );
    const preferenceColumn = playlistColumns.has('player_preference')
      ? 'player_preference'
      : 'NULL';
    const remoteColumn = playlistColumns.has('remote_sync_id')
      ? 'remote_sync_id'
      : 'NULL';
    const descriptionColumn = playlistColumns.has('description') ? 'description' : 'NULL';
    const playlistCoverColumn = playlistColumns.has('cover_url') ? 'cover_url' : 'NULL';
    const pinnedColumn = playlistColumns.has('is_pinned') ? 'is_pinned' : 'NULL';
    const updatedColumn = playlistColumns.has('updated_at') ? 'updated_at' : 'NULL';
    const syncedColumn = playlistColumns.has('last_synced_at') ? 'last_synced_at' : 'NULL';
    const artistColumns = new Set(
      rows('PRAGMA table_info(artists)').map(row => row.name),
    );
    const authorNameColumn = playlistColumns.has('author_id')
      ? '(SELECT name FROM artists WHERE artists.id = playlists.author_id)'
      : 'NULL';
    const authorMidColumn = playlistColumns.has('author_id') && artistColumns.has('source') && artistColumns.has('remote_id')
      ? "(SELECT remote_id FROM artists WHERE artists.id = playlists.author_id AND artists.source = 'bilibili')"
      : 'NULL';
    const playlistRows = rows(
      `SELECT id, title, type, ${preferenceColumn} AS player_preference, ${remoteColumn} AS remote_sync_id, ${descriptionColumn} AS description, ${playlistCoverColumn} AS cover_url, ${pinnedColumn} AS is_pinned, ${updatedColumn} AS updated_at, ${syncedColumn} AS last_synced_at, ${authorNameColumn} AS playlist_author, ${authorMidColumn} AS playlist_author_mid FROM playlists ORDER BY id`,
    );
    const trackColumns = new Set(
      rows('PRAGMA table_info(tracks)').map(row => row.name),
    );
    const coverColumn = trackColumns.has('cover_url') ? 't.cover_url' : 'NULL';
    const durationColumn = trackColumns.has('duration') ? 't.duration' : 'NULL';
    const metadataColumns = new Set(
      rows('PRAGMA table_info(bilibili_metadata)').map(row => row.name),
    );
    const validityColumn = metadataColumns.has('video_is_valid')
      ? 'b.video_is_valid'
      : 'NULL';
    const mainTitleColumn = metadataColumns.has('main_track_title')
      ? 'b.main_track_title'
      : 'NULL';

    const artistRemoteColumn = artistColumns.has('remote_id') && artistColumns.has('source')
      ? "CASE WHEN a.source = 'bilibili' THEN a.remote_id ELSE NULL END"
      : 'NULL';

    const trackRows =
      rows(`SELECT pt.playlist_id, t.id AS track_id, t.title, t.source, ${coverColumn} AS cover_url, ${durationColumn} AS duration, a.name AS artist, ${artistRemoteColumn} AS artist_remote_id, b.bvid, b.cid, ${validityColumn} AS video_is_valid, ${mainTitleColumn} AS main_track_title
      FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id
      LEFT JOIN artists a ON a.id = t.artist_id LEFT JOIN bilibili_metadata b ON b.track_id = t.id
      ORDER BY pt.playlist_id, pt.sort_key DESC, pt.track_id DESC`);
    const historyRows =
      rows(`SELECT h.id, h.start_time, h.duration_played, h.completed, t.title, ${durationColumn} AS duration, ${coverColumn} AS cover_url, t.source,
      a.name AS artist, ${artistRemoteColumn} AS artist_remote_id, b.bvid, b.cid, ${validityColumn} AS video_is_valid, ${mainTitleColumn} AS main_track_title FROM play_history h JOIN tracks t ON t.id = h.track_id
      LEFT JOIN artists a ON a.id = t.artist_id LEFT JOIN bilibili_metadata b ON b.track_id = t.id ORDER BY h.id`);
    const videoOf = (row: Row): VideoResult | undefined => {
      if (
        row.source !== 'bilibili' ||
        typeof row.bvid !== 'string' ||
        !/^BV[0-9a-zA-Z]+$/.test(row.bvid) ||
        typeof row.title !== 'string'
      )
        return;
      const midText = row.artist_remote_id;
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 备份数据库属于外部数据，须验证作者 ID。
      const mid = typeof midText === 'string' && /^[1-9]\d*$/.test(midText)
        ? Number(midText)
        : undefined;

      return {
        bvid: row.bvid,
        title: row.title,
        author: typeof row.artist === 'string' ? row.artist : '未知作者',
        ...(typeof row.main_track_title === 'string' && row.main_track_title
          ? { mainTrackTitle: row.main_track_title }
          : {}),
        ...(row.video_is_valid === 0 ? { unavailable: true } : {}),
        mid: mid !== undefined && Number.isSafeInteger(mid) ? mid : undefined,
        ...(typeof row.cover_url === 'string' && row.cover_url
          ? { pic: row.cover_url }
          : {}),
        ...(typeof row.duration === 'number' &&
        Number.isFinite(row.duration) &&
        row.duration >= 0
          ? { duration: row.duration }
          : {}),
        ...(typeof row.cid === 'number' &&
        Number.isSafeInteger(row.cid) &&
        row.cid > 0
          ? { cid: row.cid }
          : {}),
      };
    };
    let skippedTracks = 0;
    const grouped = new Map<number, VideoResult[]>();
    for (const row of trackRows) {
      const video = videoOf(row);
      if (!video || typeof row.playlist_id !== 'number') {
        skippedTracks++;
        continue;
      }
      const list = grouped.get(row.playlist_id) ?? [];
      list.push(video);
      grouped.set(row.playlist_id, list);
    }
    const hasDynamicSources =
      rows(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'dynamic_playlist_sources'",
      ).length > 0;
    const dynamicSources = hasDynamicSources
      ? rows(
          'SELECT playlist_id, source_playlist_id, position FROM dynamic_playlist_sources ORDER BY playlist_id, position, source_playlist_id',
        )
      : [];
    const typeById = new Map(
      playlistRows
        .filter(row => typeof row.id === 'number')
        .map(row => [row.id, row.type]),
    );
    const sourcesById = new Map<number, string[]>();
    let skippedDynamicSources = 0;
    for (const row of dynamicSources) {
      const parent = row.playlist_id;
      const sourceId = row.source_playlist_id;
      if (
        typeof parent !== 'number' ||
        typeById.get(parent) !== 'dynamic' ||
        typeof sourceId !== 'number' ||
        !Number.isSafeInteger(sourceId) ||
        parent === sourceId ||
        !typeById.has(sourceId) ||
        typeById.get(sourceId) === 'dynamic'
      ) {
        skippedDynamicSources++;
        continue;
      }
      const sources = sourcesById.get(parent) ?? [];
      const id = `original:${sourceId}`;
      if (sources.includes(id)) {
        skippedDynamicSources++;
        continue;
      }
      sources.push(id);
      sourcesById.set(parent, sources);
    }
    const playlists = playlistRows.map((row): LocalPlaylist => {
      if (
        typeof row.id !== 'number' ||
        !Number.isSafeInteger(row.id) ||
        typeof row.title !== 'string'
      )
        throw new Error('备份歌单数据无效');
      const authorMid = typeof row.playlist_author_mid === 'string' && /^[1-9]\d*$/.test(row.playlist_author_mid) ? Number(row.playlist_author_mid) : undefined;
      const remoteAuthor = typeof row.playlist_author === 'string' && row.playlist_author.trim()
        ? { name: row.playlist_author, ...(authorMid && Number.isSafeInteger(authorMid) ? { mid: authorMid } : {}) }
        : undefined;
      return {
        id: `original:${row.id}`,
        title: row.title,
        ...(typeof row.description === 'string' ? { description: row.description } : {}),
        ...(typeof row.cover_url === 'string' && /^(https?:)?\/\//i.test(row.cover_url) ? { coverUrl: row.cover_url } : {}),
        ...(row.is_pinned === 0 || row.is_pinned === 1 ? { isPinned: row.is_pinned === 1 } : {}),
        ...(typeof row.updated_at === 'number' && Number.isSafeInteger(row.updated_at) && row.updated_at >= 0 ? { updatedAt: row.updated_at } : {}),
        ...(typeof row.last_synced_at === 'number' && Number.isSafeInteger(row.last_synced_at) && row.last_synced_at >= 0 ? { lastSyncedAt: row.last_synced_at } : {}),
        ...(remoteAuthor ? { remoteAuthor } : {}),
        tracks: grouped.get(row.id) ?? [],
        ...((row.type === 'favorite' ||
          row.type === 'collection' ||
          row.type === 'series' ||
          row.type === 'multi_page') &&
        typeof row.remote_sync_id === 'number' &&
        Number.isSafeInteger(row.remote_sync_id) &&
        row.remote_sync_id > 0 &&
        (row.type !== 'multi_page' || row.remote_sync_id < 2251799813685248)
          ? { remoteSource: { type: row.type, id: row.remote_sync_id } }
          : {}),
        ...(row.player_preference === 'music' ||
        row.player_preference === 'podcast' ||
        row.player_preference === 'inherit'
          ? { playerPreference: row.player_preference }
          : {}),
        ...(row.type === 'dynamic' && hasDynamicSources
          ? { sourceIds: sourcesById.get(row.id) ?? [] }
          : {}),
      };
    });
    let skippedHistory = 0;
    const history: PlayRecord[] = [];
    for (const row of historyRows) {
      const video = videoOf(row);
      if (
        !video?.cid ||
        typeof row.id !== 'number' ||
        typeof row.start_time !== 'number' ||
        typeof row.duration_played !== 'number' ||
        !Number.isFinite(row.start_time) ||
        !Number.isFinite(row.duration_played)
      ) {
        skippedHistory++;
        continue;
      }
      history.push({
        id: `original:${row.id}`,
        video,
        cid: video.cid,
        startTime: row.start_time,
        durationPlayed: row.duration_played,
        ...(typeof row.duration === 'number' ? { duration: row.duration } : {}),
        completed: row.completed === 1,
      });
    }
    let settings: Record<string, unknown> = {};
    if (manifest.mmkv?.['app-storage']) {
      try {
        settings =
          JSON.parse(manifest.mmkv['app-storage']).state?.settings ?? {};
      } catch {
        /* 设置无效时只导入数据库内容。 */
      }
    }
    const source = settings.lyricSource;
    const currentStartup = manifest.mmkv?.startup_screen;
    const startup =
      currentStartup === 'home' || currentStartup === 'library'
        ? currentStartup
        : settings.startupScreen;
    const rawLoudness = manifest.orpheus?.playerQueue?.config_loudness_normalization_enabled;
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 备份清单来自外部，导入前校验类型。
    const loudnessSetting = typeof rawLoudness === 'boolean' ? { loudnessEnabled: rawLoudness } : {};
    const rawSimultaneous = settings.allowSimultaneousPlayback;
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 备份清单来自外部，导入前校验类型。
    const simultaneousSetting = typeof rawSimultaneous === 'boolean' ? { simultaneousPlayback: rawSimultaneous } : {};

    const originalQuality = manifest.orpheus?.playerQueue?.config_preferred_audio_quality;
    const audioQuality = originalQuality === 'low' ? 30216
      : originalQuality === 'standard' ? 30232
        : originalQuality === 'high' ? 30280
          : originalQuality === 'hires' ? 30251
            : originalQuality === 'dolby' ? 30250
              : undefined;
    const originalCdn = manifest.orpheus?.playerQueue?.config_bilibili_cdn;
    const cdnPreference = originalCdn === 'auto' || originalCdn === 'ali' || originalCdn === 'tencent' || originalCdn === 'huawei' || originalCdn === 'akamai' ? originalCdn : undefined;

    const loudness: NonNullable<OriginalImport['loudness']> = [];
    const originalLoudness = manifest.orpheus?.loudness;

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 外部备份必须先验证响度映射结构。
    if (originalLoudness && typeof originalLoudness === 'object' && !Array.isArray(originalLoudness)) {
      for (const [uri, measured] of Object.entries(originalLoudness)) {
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 备份的响度值来自外部，必须先验证。
        if (typeof measured !== 'number' || !Number.isFinite(measured)) continue;

        try {
          const parsed = new URL(uri);
          const bvid = parsed.searchParams.get('bvid');
          const cidText = parsed.searchParams.get('cid');
          const cid = Number(cidText);

          if (parsed.protocol === 'orpheus:' && parsed.hostname === 'bilibili' && bvid && /^BV[0-9a-zA-Z]+$/.test(bvid) && cidText && /^[1-9]\d*$/.test(cidText) && Number.isSafeInteger(cid)) {
            loudness.push({ bvid, cid, measured });
          }
        } catch { /* 跳过非 B 站 URI。 */ }
      }
    }

    return {
      exportedAt: manifest.exportedAt,
      playlists,
      history,
      skippedTracks,
      skippedHistory,
      snapshotPlaylists: playlistRows.filter(
        row =>
          row.type !== 'local' &&
          !(
            (row.type === 'favorite' ||
              row.type === 'collection' ||
              row.type === 'series' ||
              row.type === 'multi_page') &&
            typeof row.remote_sync_id === 'number' &&
            Number.isSafeInteger(row.remote_sync_id) &&
            row.remote_sync_id > 0 &&
            (row.type !== 'multi_page' || row.remote_sync_id < 2251799813685248)
          ) &&
          (row.type !== 'dynamic' || !hasDynamicSources),
      ).length,
      dynamicPlaylists: hasDynamicSources
        ? playlistRows.filter(row => row.type === 'dynamic').length
        : 0,
      skippedDynamicSources,
      ...(['auto', 'netease', 'qqmusic', 'kugou'].includes(String(source))
        ? { lyricSource: source as OriginalImport['lyricSource'] }
        : {}),
      ...(typeof settings.podcastSubtitleLanguage === 'string'
        ? { podcastSubtitleLanguage: settings.podcastSubtitleLanguage }
        : {}),
      ...(settings.defaultPlayerMode === 'music' ||
      settings.defaultPlayerMode === 'podcast'
        ? { defaultPlayerMode: settings.defaultPlayerMode }
        : {}),
      ...(typeof settings.expandMultiPageOnSync === 'boolean'
        ? { expandMultiPageOnSync: settings.expandMultiPageOnSync }
        : {}),
      ...(typeof settings.sendPlayHistory === 'boolean'
        ? { sendPlayHistory: settings.sendPlayHistory }
        : {}),
      ...simultaneousSetting,
      ...(typeof settings.enableDebugLog === 'boolean'
        ? { debugLogging: settings.enableDebugLog }
        : {}),
      audioQuality,
      cdnPreference,
      ...(settings.playerBackgroundStyle === 'fluid' ||
      settings.playerBackgroundStyle === 'gradient'
        ? { playerBackgroundStyle: settings.playerBackgroundStyle }
        : {}),
      ...(settings.nowPlayingBarStyle === 'float' ||
      settings.nowPlayingBarStyle === 'bottom'
        ? { nowPlayingBarStyle: settings.nowPlayingBarStyle }
        : {}),
      ...(typeof settings.pureWhiteBackground === 'boolean'
        ? { pureWhiteBackground: settings.pureWhiteBackground }
        : {}),
      ...(typeof settings.enableVerbatimLyrics === 'boolean'
        ? { verbatimLyrics: settings.enableVerbatimLyrics }
        : {}),
      ...(typeof settings.enableOldSchoolStyleLyric === 'boolean'
        ? { oldSchoolLyrics: settings.enableOldSchoolStyleLyric }
        : {}),
      ...([1, 2, 3, 6].includes(settings.downloadMaxParallelTasks as number)
        ? {
            downloadParallelism: settings.downloadMaxParallelTasks as
              1 | 2 | 3 | 6,
          }
        : {}),
      ...(typeof manifest.orpheus?.playerQueue
        ?.config_restore_position_enabled === 'boolean'
        ? {
            restorePosition:
              manifest.orpheus.playerQueue.config_restore_position_enabled,
          }
        : {}),
      ...(typeof manifest.orpheus?.playerQueue
        ?.config_autoplay_on_start_enabled === 'boolean'
        ? {
            autoplayOnStart:
              manifest.orpheus.playerQueue.config_autoplay_on_start_enabled,
          }
        : {}),
      ...loudnessSetting,
      loudness,
      ...(startup === 'home' || startup === 'library'
        ? { startupScreen: startup }
        : {}),
    };
  } finally {
    db.close();
  }
}

/** 保留当前小程序其他数据；相同原版歌单和历史 ID 重复导入时更新或去重。 */
export function applyOriginalBackup(
  store: KeyValueStore,
  input: OriginalImport,
) {
  const backup = createBackup(store);
  const playlists = JSON.parse(
    String(backup.values['library.playlists'] ?? '[]'),
  ) as LocalPlaylist[];
  const history = JSON.parse(
    String(backup.values['player.history'] ?? '[]'),
  ) as PlayRecord[];
  const importedIds = new Set(input.playlists.map(item => item.id));
  const historyIds = new Set(history.map(item => item.id).filter(Boolean));
  backup.values['library.playlists'] = JSON.stringify([
    ...playlists.filter(item => !importedIds.has(item.id)),
    ...input.playlists,
  ]);
  backup.values['player.history'] = JSON.stringify([
    ...history,
    ...input.history.filter(item => !historyIds.has(item.id)),
  ]);
  if (input.lyricSource) backup.values['lyrics.source'] = input.lyricSource;
  if (input.sendPlayHistory !== undefined)
    backup.values['bilibili.sendPlayHistory'] = input.sendPlayHistory;
  if (input.startupScreen) backup.values.startup_screen = input.startupScreen;
  if (input.playerBackgroundStyle !== undefined)
    backup.values['appearance.playerBackgroundStyle'] =
      input.playerBackgroundStyle;
  if (input.nowPlayingBarStyle !== undefined)
    backup.values['appearance.nowPlayingBarStyle'] = input.nowPlayingBarStyle;
  if (input.pureWhiteBackground !== undefined)
    backup.values['appearance.pureWhiteBackground'] = input.pureWhiteBackground;
  if (input.expandMultiPageOnSync !== undefined)
    backup.values['sync.expandMultiPage'] = input.expandMultiPageOnSync;
  if (input.downloadParallelism !== undefined)
    backup.values['downloads.parallelism'] = input.downloadParallelism;
  if (input.podcastSubtitleLanguage !== undefined)
    backup.values['player.podcastSubtitleLanguage'] =
      input.podcastSubtitleLanguage;
  if (input.defaultPlayerMode !== undefined)
    backup.values['player.defaultMode'] = input.defaultPlayerMode;

  if (input.audioQuality !== undefined)
    backup.values['player.audioQuality'] = input.audioQuality;

  if (input.cdnPreference !== undefined)
    backup.values['player.cdn'] = input.cdnPreference;
  if (input.restorePosition !== undefined)
    backup.values['player.restorePosition'] = input.restorePosition;
  if (input.autoplayOnStart !== undefined)
    backup.values['player.autoplayOnStart'] = input.autoplayOnStart;

  if (input.loudnessEnabled !== undefined)
    backup.values['player.loudnessEnabled'] = input.loudnessEnabled;

  if (input.simultaneousPlayback !== undefined)
    backup.values['player.simultaneousPlayback'] = input.simultaneousPlayback;

  if (input.debugLogging !== undefined)
    backup.values['diagnostics.debug'] = input.debugLogging;

  for (const item of input.loudness ?? []) {
    if (/^BV[0-9a-zA-Z]+$/.test(item.bvid) && Number.isSafeInteger(item.cid) && item.cid > 0 && Number.isFinite(item.measured))
      backup.values[`player.loudness.${item.bvid}.${item.cid}`] = item.measured;
  }

  if (input.verbatimLyrics !== undefined)
    backup.values['lyrics.verbatim'] = input.verbatimLyrics;
  if (input.oldSchoolLyrics !== undefined)
    backup.values['lyrics.oldSchool'] = input.oldSchoolLyrics;
  restoreBackup(store, backup);
}
