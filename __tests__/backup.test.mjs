import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createBackup,
  parseBackup,
  restoreBackup,
} from '../src/backup/format.ts';

function makeStore(initial) {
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

test('小程序备份恢复歌单、历史和设置，不触碰凭据与下载文件索引', () => {
  const video = { bvid: 'BV123', cid: 11, title: '歌', author: '作者', mainTrackTitle: '主视频' };
  const source = makeStore({
    'library.playlists': JSON.stringify([
      { id: '1', title: '歌单', tracks: [video] },
      { id: '2', title: '动态歌单', tracks: [], sourceIds: ['1', '3'] },
    ]),
    'player.shuffle': true,
    'player.resume.BV123.11': JSON.stringify({
      position: 20,
      duration: 60,
      updatedAt: 100,
    }),
    'player.defaultMode': 'podcast',
    'player.restorePosition': true,
    'player.autoplayOnStart': false,
    'lyrics.verbatim': false,
    'lyrics.oldSchool': true,
    'downloads.parallelism': 3,
    startup_screen: 'library',
    'appearance.pureWhiteBackground': true,
    'appearance.nowPlayingBarStyle': 'bottom',
    'appearance.playerBackgroundStyle': 'gradient',
    'lyrics.BV123': JSON.stringify({ lrc: '[00:01.00]歌词', offset: 0 }),
    'bilibili.cookie': 'secret',
    'downloads.tasks': '[]',
  });
  const backup = createBackup(source, new Date('2026-01-01T00:00:00Z'));
  assert.equal(backup.values['bilibili.cookie'], undefined);
  assert.equal(backup.values['downloads.tasks'], undefined);
  const destination = makeStore({
    'bilibili.cookie': 'existing',
    'downloads.tasks': 'existing',
    'library.favorites': '[]',
  });
  restoreBackup(destination, parseBackup(JSON.stringify(backup)));
  assert.equal(
    destination.values.get('library.playlists'),
    source.values.get('library.playlists'),
  );
  assert.equal(destination.values.get('player.shuffle'), true);
  assert.equal(
    destination.values.get('player.resume.BV123.11'),
    source.values.get('player.resume.BV123.11'),
  );
  assert.equal(destination.values.get('player.defaultMode'), 'podcast');
  assert.equal(destination.values.get('player.restorePosition'), true);
  assert.equal(destination.values.get('player.autoplayOnStart'), false);
  assert.equal(destination.values.get('lyrics.verbatim'), false);
  assert.equal(destination.values.get('lyrics.oldSchool'), true);
  assert.equal(destination.values.get('downloads.parallelism'), 3);
  assert.equal(destination.values.get('startup_screen'), 'library');
  assert.equal(destination.values.get('appearance.pureWhiteBackground'), true);
  assert.equal(
    destination.values.get('appearance.nowPlayingBarStyle'),
    'bottom',
  );
  assert.equal(destination.values.has('library.favorites'), false);
  assert.equal(destination.values.get('bilibili.cookie'), 'existing');
  assert.equal(destination.values.get('downloads.tasks'), 'existing');
});

test('无效字段和原版 ZIP 不能覆盖当前数据', () => {
  const store = makeStore({ 'library.favorites': '[]' });
  const malicious = {
    format: 'bbplayer-htyf',
    version: 1,
    exportedAt: '2026-01-01T00:00:00Z',
    values: { 'bilibili.cookie': 'x' },
  };
  assert.throws(() => restoreBackup(store, malicious), /不支持的字段/);
  assert.throws(() => parseBackup('PK\u0003\u0004'), /原版 ZIP/);
  assert.equal(store.values.get('library.favorites'), '[]');
  const invalid = { ...malicious, values: { 'library.playlists': JSON.stringify([
    { id: '1', title: '歌单', tracks: [{ bvid: 'BV123', title: '歌', author: '作者', mainTrackTitle: 3 }] },
  ]) } };
  assert.throws(() => parseBackup(JSON.stringify(invalid)), /无效/);
});

test('无损与杜比音质偏好可备份恢复，拒绝未知音质', () => {
  for (const quality of [30251, 30250]) {
    const backup = createBackup(makeStore({ 'player.audioQuality': quality }));
    const destination = makeStore({});
    restoreBackup(destination, parseBackup(JSON.stringify(backup)));
    assert.equal(destination.values.get('player.audioQuality'), quality);
  }
  const backup = createBackup(makeStore({ 'player.audioQuality': 30280 }));
  backup.values['player.audioQuality'] = 999;
  assert.throws(() => parseBackup(JSON.stringify(backup)), /音质设置无效/);
});

void test('响度设置和曲目响度可备份，旧备份不会清除现有响度', () => {
  const source = makeStore({ 'player.loudnessEnabled': false, 'player.loudness.BV123.11': -8 });
  const backup = createBackup(source);
  const destination = makeStore({});

  restoreBackup(destination, backup);
  assert.equal(destination.values.get('player.loudnessEnabled'), false);
  assert.equal(destination.values.get('player.loudness.BV123.11'), -8);
  const old = { ...backup, values: { 'player.shuffle': true } };
  restoreBackup(destination, old);
  assert.equal(destination.values.get('player.loudnessEnabled'), false);
  assert.equal(destination.values.get('player.loudness.BV123.11'), -8);
});

void test('同时播放设置支持备份恢复并兼容旧备份', () => {
  const backup = createBackup(makeStore({ 'player.simultaneousPlayback': true }));
  const destination = makeStore({});

  restoreBackup(destination, backup);
  assert.equal(destination.values.get('player.simultaneousPlayback'), true);
  restoreBackup(destination, { ...backup, values: { 'player.shuffle': false } });
  assert.equal(destination.values.get('player.simultaneousPlayback'), true);
});

test('本地歌单替换确认偏好可随备份恢复，旧备份保留原值', () => {
  const backup = createBackup(makeStore({ 'playlist.ignoreReplaceAlert': true }));
  const destination = makeStore({});
  restoreBackup(destination, backup);
  assert.equal(destination.values.get('playlist.ignoreReplaceAlert'), true);
  restoreBackup(destination, { ...backup, values: { 'player.shuffle': false } });
  assert.equal(destination.values.get('playlist.ignoreReplaceAlert'), true);
  restoreBackup(destination, createBackup(makeStore({})));
  assert.equal(destination.values.has('playlist.ignoreReplaceAlert'), false);
});

test('恢复写入失败时还原已经修改的字段', () => {
  const store = makeStore({
    'player.shuffle': false,
    'player.repeatMode': 'off',
  });
  const realSet = store.set;
  let failed = false;
  store.set = (key, value) => {
    if (key === 'player.repeatMode' && !failed) {
      failed = true;
      throw new Error('写入失败');
    }
    realSet(key, value);
  };
  const backup = {
    format: 'bbplayer-htyf',
    version: 1,
    exportedAt: '2026-01-01T00:00:00Z',
    values: { 'player.shuffle': true, 'player.repeatMode': 'queue' },
  };
  assert.throws(() => restoreBackup(store, backup), /写入失败/);
  assert.equal(store.values.get('player.shuffle'), false);
  assert.equal(store.values.get('player.repeatMode'), 'off');
});

test('恢复备份会清空旧共享队列，失败时恢复原队列', () => {
  const queueKeys = ['shared.pendingTitles', 'shared.pendingAdditions', 'shared.pendingRemovals', 'shared.pendingReorders'];
  const initial = Object.fromEntries(queueKeys.map(key => [key, `["${key}"]`]));
  const backup = { format: 'bbplayer-htyf', version: 1, exportedAt: '2026-01-01T00:00:00Z', values: { 'player.shuffle': true } };
  const store = makeStore(initial);
  restoreBackup(store, backup);
  for (const key of queueKeys) assert.equal(store.values.has(key), false);

  const failing = makeStore(initial);
  const remove = failing.remove;
  let failed = false;
  failing.remove = key => {
    if (key === 'shared.pendingRemovals' && !failed) {
      failed = true;
      throw new Error('队列清理失败');
    }
    remove(key);
  };
  assert.throws(() => restoreBackup(failing, backup), /队列清理失败/);
  for (const key of queueKeys) assert.equal(failing.values.get(key), initial[key]);
});

test('旧备份保留当前断点，新备份可清空断点，损坏记录不会覆盖数据', () => {
  const oldRecord = JSON.stringify({
    position: 12,
    duration: 60,
    updatedAt: 100,
  });
  const destination = makeStore({ 'player.resume.BV123.11': oldRecord });
  const oldBackup = {
    format: 'bbplayer-htyf',
    version: 1,
    exportedAt: '2026-01-01T00:00:00Z',
    values: { 'player.shuffle': true },
  };
  restoreBackup(destination, oldBackup);
  assert.equal(destination.values.get('player.resume.BV123.11'), oldRecord);
  assert.throws(
    () =>
      restoreBackup(destination, {
        ...oldBackup,
        values: { 'player.resumeBackup': true, 'player.resume.BV123.11': '{}' },
      }),
    /断点无效/,
  );
  assert.equal(destination.values.get('player.resume.BV123.11'), oldRecord);
  restoreBackup(destination, {
    ...oldBackup,
    values: { 'player.resumeBackup': true },
  });
  assert.equal(destination.values.has('player.resume.BV123.11'), false);
});

test('歌曲信息备份按分 P 保存并拒绝损坏数据', () => {
  const key = 'track.metadata.BV123.42';
  const source = makeStore({ [key]: JSON.stringify({ title: '新标题', cover: 'https://example.invalid/cover.jpg' }) });
  const backup = createBackup(source, new Date('2026-01-01T00:00:00Z'));
  const destination = makeStore({});
  restoreBackup(destination, parseBackup(JSON.stringify(backup)));
  assert.equal(destination.values.get(key), source.values.get(key));
  assert.throws(() => parseBackup(JSON.stringify({ ...backup, values: { [key]: '{"title":"","cover":null}' } })), /歌曲信息无效/);
});

test('旧备份不删除歌曲信息；新备份可清空不再存在的编辑', () => {
  const key = 'track.metadata.BV123.42';
  const edit = JSON.stringify({ title: '已编辑', cover: null });
  const destination = makeStore({ [key]: edit });
  const newer = createBackup(makeStore({}), new Date('2026-01-01T00:00:00Z'));
  const older = { ...newer, values: { ...newer.values } };
  delete older.values['track.metadataBackup'];
  restoreBackup(destination, older);
  assert.equal(destination.values.get(key), edit);
  restoreBackup(destination, newer);
  assert.equal(destination.values.has(key), false);
});

void test('歌单描述和嵌入封面可在备份校验后恢复', () => {
  const playlists = [{ id: 'local:1', title: '测试', description: '描述', coverUrl: 'data:image/png;base64,aGVsbG8=', tracks: [] }];
  const source = makeStore({ 'library.playlists': JSON.stringify(playlists) });
  const target = makeStore({});
  const backup = parseBackup(JSON.stringify(createBackup(source)));
  restoreBackup(target, backup);
  assert.deepEqual(JSON.parse(target.values.get('library.playlists')), playlists);
});

void test('歌单备份保留置顶和修改时间并拒绝无效值', () => {
  const playlist = { id: 'local:pin', title: '置顶', isPinned: true, updatedAt: 1700000000000, tracks: [] };
  const backup = createBackup(makeStore({ 'library.playlists': JSON.stringify([playlist]) }));
  const destination = makeStore({});
  restoreBackup(destination, parseBackup(JSON.stringify(backup)));
  assert.deepEqual(JSON.parse(destination.values.get('library.playlists')), [playlist]);
  for (const invalid of [{ ...playlist, isPinned: 'true' }, { ...playlist, updatedAt: -1 }, { ...playlist, updatedAt: 1.5 }]) {
    assert.throws(() => parseBackup(JSON.stringify({ ...backup, values: { ...backup.values, 'library.playlists': JSON.stringify([invalid]) } })), /备份歌单无效/);
  }
});


test('歌词跳过自动获取标记可备份并校验类型', () => {
  const lyrics = JSON.stringify({ lrc: '', tlyric: '', romalrc: '', offset: 0, manualSkip: true });
  const source = makeStore({ 'lyrics.BV123.7': lyrics });
  const backup = createBackup(source, new Date('2026-01-01T00:00:00Z'));
  const target = makeStore({});
  restoreBackup(target, parseBackup(JSON.stringify(backup)));
  assert.equal(target.values.get('lyrics.BV123.7'), lyrics);
  backup.values['lyrics.BV123.7'] = JSON.stringify({ lrc: '', manualSkip: 'true' });
  assert.throws(() => parseBackup(JSON.stringify(backup)), /歌词内容无效/);
});
