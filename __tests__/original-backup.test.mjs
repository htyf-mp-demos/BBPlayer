import assert from 'node:assert/strict';
import { test } from 'node:test';
import JSZip from 'jszip';
import initSqlJs from 'sql.js/dist/sql-asm.js';
import {
  applyOriginalBackup,
  readOriginalBackup,
} from '../src/backup/original.ts';

function store(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getAllKeys: () => [...values.keys()],
    getString: key =>
      typeof values.get(key) === 'string' ? values.get(key) : undefined,
    getNumber: key =>
      typeof values.get(key) === 'number' ? values.get(key) : undefined,
    getBoolean: key =>
      typeof values.get(key) === 'boolean' ? values.get(key) : undefined,
    set: (key, value) => values.set(key, value),
    remove: key => values.delete(key),
  };
}

async function fixture(
  version = 2,
  withDynamic = false,
  withPreference = false,
  withRemote = false,
  withMultiPage = false,
  withArtistMetadata = false,
  artistRemoteId = '123456',
  originalPlayerConfig = {},
  withPin = false,
  withValidity = false,
  withPlaylistAuthor = false,
) {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run(`CREATE TABLE playlists (id INTEGER, title TEXT, type TEXT);
    CREATE TABLE artists (id INTEGER, name TEXT);
    CREATE TABLE tracks (id INTEGER, title TEXT, source TEXT, artist_id INTEGER, duration INTEGER);
    CREATE TABLE bilibili_metadata (track_id INTEGER, bvid TEXT, cid INTEGER);
    CREATE TABLE playlist_tracks (playlist_id INTEGER, track_id INTEGER, sort_key TEXT);
    CREATE TABLE play_history (id INTEGER, track_id INTEGER, start_time INTEGER, duration_played INTEGER, completed INTEGER);
    INSERT INTO playlists VALUES (1, '歌单', 'local'), (2, '动态歌单', 'dynamic');
    INSERT INTO artists VALUES (1, '作者');
    INSERT INTO tracks VALUES (1, '第一集', 'bilibili', 1, 60), (2, '第二集', 'bilibili', 1, 90), (3, '本地歌曲', 'local', 1, 30);
    INSERT INTO bilibili_metadata VALUES (1, 'BV123', 11), (2, 'BV123', 22);
    INSERT INTO playlist_tracks VALUES (1, 2, 'b'), (1, 1, 'a'), (1, 3, 'c');
    INSERT INTO play_history VALUES (5, 2, 10000, 80, 1), (6, 3, 11000, 10, 0);`);
  if (withDynamic)
    db.run(`CREATE TABLE dynamic_playlist_sources (playlist_id INTEGER, source_playlist_id INTEGER, position INTEGER);
    INSERT INTO playlists VALUES (3, '第二歌单', 'local');
    INSERT INTO playlist_tracks VALUES (3, 1, 'c');
    INSERT INTO dynamic_playlist_sources VALUES (2, 3, 0), (2, 1, 1), (2, 99, 2);`);
  if (withPreference)
    db.run(
      "ALTER TABLE playlists ADD COLUMN player_preference TEXT; UPDATE playlists SET player_preference = 'podcast' WHERE id = 1",
    );
  if (withRemote)
    db.run(
      "ALTER TABLE playlists ADD COLUMN remote_sync_id INTEGER; UPDATE playlists SET type = 'favorite', remote_sync_id = 123 WHERE id = 1",
    );
  if (withMultiPage)
    db.run(
      "ALTER TABLE playlists ADD COLUMN remote_sync_id INTEGER; UPDATE playlists SET type = 'multi_page', remote_sync_id = 170001 WHERE id = 1",
    );
  if (withArtistMetadata)
  {
    db.run("ALTER TABLE artists ADD COLUMN source TEXT; ALTER TABLE artists ADD COLUMN remote_id TEXT; ALTER TABLE tracks ADD COLUMN cover_url TEXT; UPDATE tracks SET cover_url = 'https://example.invalid/track.jpg' WHERE id = 2");
    db.run("UPDATE artists SET source = 'bilibili', remote_id = ? WHERE id = 1", [artistRemoteId]);
  }
  db.run("ALTER TABLE playlists ADD COLUMN description TEXT; ALTER TABLE playlists ADD COLUMN cover_url TEXT; UPDATE playlists SET description = '歌单描述', cover_url = 'https://example.invalid/cover.jpg' WHERE id = 1");
  if (withPin) db.run('ALTER TABLE playlists ADD COLUMN is_pinned INTEGER; ALTER TABLE playlists ADD COLUMN updated_at INTEGER; UPDATE playlists SET is_pinned = 1, updated_at = 123456 WHERE id = 1');
  if (withValidity) db.run("ALTER TABLE bilibili_metadata ADD COLUMN video_is_valid INTEGER; ALTER TABLE bilibili_metadata ADD COLUMN main_track_title TEXT; UPDATE bilibili_metadata SET video_is_valid = 0, main_track_title = '主视频标题' WHERE track_id = 2");
  if (withPlaylistAuthor) db.run('ALTER TABLE playlists ADD COLUMN author_id INTEGER; ALTER TABLE playlists ADD COLUMN last_synced_at INTEGER; UPDATE playlists SET author_id = 1, last_synced_at = 123456 WHERE id = 1');
  const zip = new JSZip();
  zip.file(
    'manifest.json',
    JSON.stringify({
      version,
      exportedAt: '2026-01-01T00:00:00Z',
      orpheus: {
        loudness: {
          'orpheus://bilibili?bvid=BV123&cid=11&hires=0&dolby=0': -8,
          'orpheus://bilibili?bvid=BV123&hires=0': -4,
          'https://example.invalid/?bvid=BV123&cid=12': -3,
        },
        playerQueue: {
          config_restore_position_enabled: true,
          config_autoplay_on_start_enabled: false,
          config_loudness_normalization_enabled: false,
          ...originalPlayerConfig,
        },
      },
      mmkv: {
        startup_screen: 'library',
        'app-storage': JSON.stringify({
          state: {
            settings: {
              lyricSource: 'kugou',
              sendPlayHistory: true,
              allowSimultaneousPlayback: true,
              enableDebugLog: true,
              startupScreen: 'home',
              pureWhiteBackground: true,
              nowPlayingBarStyle: 'bottom',
              playerBackgroundStyle: 'gradient',
              downloadMaxParallelTasks: 3,
              enableVerbatimLyrics: false,
              enableOldSchoolStyleLyric: true,
            },
          },
        }),
      },
    }),
  );
  zip.file('database.db', db.export());
  db.close();
  return zip.generateAsync({ type: 'uint8array' });
}

void test('原版备份恢复失效视频标记，同时兼容旧数据库', async () => {
  const backup = await readOriginalBackup(await fixture(2, false, false, false, false, false, '123456', {}, false, true));
  const playlist = backup.playlists.find(item => item.title === '歌单');
  assert.equal(playlist.tracks.find(item => item.cid === 22).unavailable, true);
  assert.equal(playlist.tracks.find(item => item.cid === 22).mainTrackTitle, '主视频标题');
  assert.equal(playlist.tracks.find(item => item.cid === 11).unavailable, undefined);
});

void test('原版备份恢复歌单和历史的作者 ID、历史封面', async () => {
  const imported = await readOriginalBackup(await fixture(2, false, false, false, false, true));
  assert.equal(imported.playlists[0].tracks[0].mid, 123456);
  assert.equal(imported.playlists[0].tracks[0].pic, 'https://example.invalid/track.jpg');
  assert.equal(imported.history[0].video.mid, 123456);
  assert.equal(imported.history[0].video.pic, 'https://example.invalid/track.jpg');
  const target = store();
  applyOriginalBackup(target, imported);
  const history = JSON.parse(target.values.get('player.history'));
  assert.equal(history[0].video.mid, 123456);
  assert.equal(history[0].video.pic, 'https://example.invalid/track.jpg');
});

void test('原版备份恢复远程歌单创建者和同步时间，兼容旧数据库', async () => {
  const imported = await readOriginalBackup(await fixture(2, false, false, true, false, true, '123456', {}, false, false, true));
  assert.deepEqual(imported.playlists[0].remoteAuthor, { name: '作者', mid: 123456 });
  assert.equal(imported.playlists[0].lastSyncedAt, 123456);
  const target = store();
  applyOriginalBackup(target, imported);
  const saved = JSON.parse(target.values.get('library.playlists'));
  assert.deepEqual(saved[0].remoteAuthor, { name: '作者', mid: 123456 });
  assert.equal(saved[0].lastSyncedAt, 123456);
  const older = await readOriginalBackup(await fixture());
  assert.equal(older.playlists[0].remoteAuthor, undefined);
  assert.equal(older.playlists[0].lastSyncedAt, undefined);
});

void test('原版备份忽略不安全或无效的作者 ID', async () => {
  for (const remoteId of ['0', 'abc', '9007199254740992']) {
    const imported = await readOriginalBackup(await fixture(2, false, false, false, false, true, remoteId));
    assert.equal(imported.history[0].video.mid, undefined);
    assert.equal(imported.playlists[0].tracks[0].mid, undefined);
  }
});

void test('原版首选音质和 CDN 恢复为小程序对应设置', async () => {
  const cases = [['low', 30216], ['standard', 30232], ['high', 30280], ['hires', 30251], ['dolby', 30250]];
  for (const [original, expected] of cases) {
    const imported = await readOriginalBackup(await fixture(2, false, false, false, false, false, '123456', { config_preferred_audio_quality: original, config_bilibili_cdn: 'huawei' }));
    const target = store({ 'player.audioQuality': 30216, 'player.cdn': 'ali' });
    applyOriginalBackup(target, imported);
    assert.equal(target.values.get('player.audioQuality'), expected);
    assert.equal(target.values.get('player.cdn'), 'huawei');
  }
});

void test('原版备份缺失或包含无效音质和 CDN 时保留现有设置', async () => {
  for (const originalPlayerConfig of [{}, { config_preferred_audio_quality: 'unknown', config_bilibili_cdn: 'invalid' }, { config_preferred_audio_quality: '__proto__', config_bilibili_cdn: 123 }]) {
    const imported = await readOriginalBackup(await fixture(2, false, false, false, false, false, '123456', originalPlayerConfig));
    const target = store({ 'player.audioQuality': 30232, 'player.cdn': 'akamai' });
    applyOriginalBackup(target, imported);
    assert.equal(target.values.get('player.audioQuality'), 30232);
    assert.equal(target.values.get('player.cdn'), 'akamai');
  }
});

test('原版备份按排序和分 P 读取，合并后重复导入不会重复历史', async () => {
  const imported = await readOriginalBackup(await fixture());
  assert.deepEqual(
    imported.playlists[0].tracks.map(item => item.cid),
    [22, 11],
  );
  assert.equal(imported.skippedTracks, 1);
  assert.equal(imported.skippedHistory, 1);
  assert.equal(imported.snapshotPlaylists, 1);
  assert.equal(imported.history[0].cid, 22);
  const target = store({
    'library.playlists': JSON.stringify([
      { id: 'existing', title: '已有', tracks: [] },
    ]),
    'bilibili.cookie': 'secret',
  });
  applyOriginalBackup(target, imported);
  applyOriginalBackup(target, imported);
  assert.equal(JSON.parse(target.values.get('library.playlists')).length, 3);
  assert.equal(JSON.parse(target.values.get('player.history')).length, 1);
  assert.equal(target.values.get('lyrics.source'), 'kugou');
  assert.equal(target.values.get('startup_screen'), 'library');
  assert.equal(target.values.get('appearance.pureWhiteBackground'), true);
  assert.equal(target.values.get('appearance.nowPlayingBarStyle'), 'bottom');
  assert.equal(
    target.values.get('appearance.playerBackgroundStyle'),
    'gradient',
  );
  assert.equal(target.values.get('downloads.parallelism'), 3);
  assert.equal(target.values.get('player.restorePosition'), true);
  assert.equal(target.values.get('player.autoplayOnStart'), false);
  assert.equal(target.values.get('player.loudnessEnabled'), false);
  assert.equal(target.values.get('player.simultaneousPlayback'), true);
  assert.equal(target.values.get('diagnostics.debug'), true);
  assert.equal(target.values.get('player.loudness.BV123.11'), -8);
  assert.equal(target.values.has('player.loudness.BV123.12'), false);
  assert.equal(target.values.get('lyrics.verbatim'), false);
  assert.equal(target.values.get('lyrics.oldSchool'), true);
  assert.equal(target.values.get('bilibili.cookie'), 'secret');
});

test('原版动态歌单恢复源引用及其顺序，而非空静态快照', async () => {
  const { expandDynamicPlaylists } = await import('../src/dynamic-playlist.ts');
  const imported = await readOriginalBackup(await fixture(2, true));
  assert.deepEqual(imported.playlists[1].sourceIds, [
    'original:3',
    'original:1',
  ]);
  assert.equal(imported.dynamicPlaylists, 1);
  assert.equal(imported.snapshotPlaylists, 0);
  assert.equal(imported.skippedDynamicSources, 1);
  assert.deepEqual(
    expandDynamicPlaylists(imported.playlists)[1].tracks.map(
      track => track.cid,
    ),
    [11, 22],
  );
  const target = store();
  applyOriginalBackup(target, imported);
  const saved = JSON.parse(target.values.get('library.playlists'));
  assert.deepEqual(saved.find(list => list.id === 'original:2').sourceIds, [
    'original:3',
    'original:1',
  ]);
});

test('原版调试日志设置缺失或无效时保留当前值', async () => {
  for (const value of [undefined, 'true', false]) {
    const zip = await JSZip.loadAsync(await fixture());
    const manifest = JSON.parse(await zip.file('manifest.json').async('string'));
    const state = JSON.parse(manifest.mmkv['app-storage']);
    state.state.settings.enableDebugLog = value;
    manifest.mmkv['app-storage'] = JSON.stringify(state);
    zip.file('manifest.json', JSON.stringify(manifest));
    const imported = await readOriginalBackup(await zip.generateAsync({ type: 'uint8array' }));
    const target = store({ 'diagnostics.debug': true });
    applyOriginalBackup(target, imported);
    assert.equal(target.values.get('diagnostics.debug'), value === false ? false : true);
  }
});

test('拒绝原版旧版本或包含额外文件的备份', async () => {
  await assert.rejects(readOriginalBackup(await fixture(1)), /v2/);
  const zip = new JSZip();
  zip.file('manifest.json', '{}');
  zip.file('database.db', 'invalid');
  zip.file('extra', 'unexpected');
  await assert.rejects(
    readOriginalBackup(await zip.generateAsync({ type: 'uint8array' })),
    /意外文件/,
  );
});

test('原版歌单播放器偏好随备份恢复，旧数据库仍可读取', async () => {
  const imported = await readOriginalBackup(await fixture(2, false, true));
  assert.equal(imported.playlists[0].playerPreference, 'podcast');
  const target = store();
  applyOriginalBackup(target, imported);
  assert.equal(
    JSON.parse(target.values.get('library.playlists'))[0].playerPreference,
    'podcast',
  );
  assert.equal(
    (await readOriginalBackup(await fixture())).playlists[0].playerPreference,
    undefined,
  );
});

test('原版远端歌单保留同步来源与动态歌单引用，旧备份继续作为快照', async () => {
  const imported = await readOriginalBackup(
    await fixture(2, true, false, true),
  );
  assert.equal(imported.playlists[0].id, 'original:1');
  assert.equal(imported.playlists[0].description, '歌单描述');
  assert.equal(imported.playlists[0].coverUrl, 'https://example.invalid/cover.jpg');
  assert.deepEqual(imported.playlists[0].remoteSource, {
    type: 'favorite',
    id: 123,
  });
  assert.ok(imported.playlists[1].sourceIds.includes('original:1'));
  const target = store();
  applyOriginalBackup(target, imported);
  assert.deepEqual(
    JSON.parse(target.values.get('library.playlists'))[0].remoteSource,
    { type: 'favorite', id: 123 },
  );
  const older = await readOriginalBackup(await fixture());
  assert.equal(older.snapshotPlaylists, 1);
});

test('原版分 P 歌单保留 AV 来源，可在小程序备份中往返', async () => {
  const imported = await readOriginalBackup(
    await fixture(2, false, false, false, true),
  );
  assert.deepEqual(imported.playlists[0].remoteSource, {
    type: 'multi_page',
    id: 170001,
  });
  const target = store();
  applyOriginalBackup(target, imported);
  assert.deepEqual(
    JSON.parse(target.values.get('library.playlists'))[0].remoteSource,
    { type: 'multi_page', id: 170001 },
  );
});

void test('原版置顶歌单及修改时间随备份恢复，旧结构保持兼容', async () => {
  const imported = await readOriginalBackup(await fixture(2, false, false, false, false, false, '123456', {}, true));
  assert.equal(imported.playlists[0].isPinned, true);
  assert.equal(imported.playlists[0].updatedAt, 123456);
  const target = store();
  applyOriginalBackup(target, imported);
  assert.equal(JSON.parse(target.values.get('library.playlists'))[0].isPinned, true);
  const old = await readOriginalBackup(await fixture());
  assert.equal(old.playlists[0].isPinned, undefined);
});
