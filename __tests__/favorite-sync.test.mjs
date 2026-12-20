import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commitRemoteTracks, prepareFavoriteSync, remotePlaylistAuthor } from '../src/features/playlist/sync/favorite.ts';

test('远程歌单保留创建者并只在成功同步后更新时间', () => {
  assert.deepEqual(remotePlaylistAuthor('作者', 123), { name: '作者', mid: 123 });
  assert.deepEqual(remotePlaylistAuthor('作者', -1), { name: '作者' });
  assert.equal(remotePlaylistAuthor('  ', 123), undefined);
  const track = { bvid: 'BV1', title: '歌曲', author: '作者' };
  const initial = { remoteAuthor: { name: '作者', mid: 123 }, description: '简介' };
  const created = commitRemoteTracks([], 'one', '歌单', [track], null, initial, 1000);
  assert.equal(created[0].lastSyncedAt, 1000);
  assert.deepEqual(created[0].remoteAuthor, initial.remoteAuthor);
  const updated = commitRemoteTracks(created, 'one', '远端标题', [], JSON.stringify([track]), undefined, 2000);
  assert.equal(updated[0].lastSyncedAt, 2000);
  assert.equal(updated[0].title, '歌单');
  assert.deepEqual(updated[0].remoteAuthor, initial.remoteAuthor);
  assert.throws(() => commitRemoteTracks(created, 'one', '歌单', [], '[]', undefined, 3000), /同步期间已发生变化/);
  assert.equal(created[0].lastSyncedAt, 1000);
});

test('旧远程歌单同步时补齐创建者，保留同步期间的本地编辑', () => {
  const track = { bvid: 'BV1', title: '歌曲', author: '作者' };
  const legacy = [{ id: 'one', title: '自定义标题', tracks: [track] }];
  const author = { name: '作者', mid: 123 };
  const restored = commitRemoteTracks(legacy, 'one', '远端标题', [], JSON.stringify([track]), { remoteAuthor: author }, 2000);
  assert.deepEqual(restored[0].remoteAuthor, author);
  assert.equal(restored[0].title, '自定义标题');
  const renamed = [{ ...legacy[0], remoteAuthor: { name: '其他作者', mid: 456 } }];
  assert.deepEqual(commitRemoteTracks(renamed, 'one', '', [], JSON.stringify([track]), { remoteAuthor: author }, 2000)[0].remoteAuthor, renamed[0].remoteAuthor);
  const nameOnly = [{ ...legacy[0], remoteAuthor: { name: '作者' } }];
  assert.deepEqual(commitRemoteTracks(nameOnly, 'one', '', [], JSON.stringify([track]), { remoteAuthor: author }, 2000)[0].remoteAuthor, author);
  const differentName = [{ ...legacy[0], remoteAuthor: { name: '本地作者' } }];
  assert.deepEqual(commitRemoteTracks(differentName, 'one', '', [], JSON.stringify([track]), { remoteAuthor: author }, 2000)[0].remoteAuthor, differentName[0].remoteAuthor);
});

void test('收藏夹分 P 数量不符时拒绝保存不完整展开结果', async () => {
  const video = { bvid: 'BV1', title: '视频', author: '作者', pageCount: 3 };
  const parts = [{ cid: 1, page: 1, part: '一' }, { cid: 2, page: 2, part: '二' }];
  await assert.rejects(prepareFavoriteSync([video], true, async () => parts, new AbortController().signal, () => {}), /分 P 数据不完整/);
});

test('收藏夹同步保留视频顺序，分 P 按原顺序展开', async () => {
  const videos = [
    { bvid: 'BV1', title: '视频一', author: '甲' },
    { bvid: 'BV2', title: '视频二', author: '乙' },
    { bvid: 'BV3', title: '失效视频', author: '丙', unavailable: true },
  ];
  const signal = new AbortController().signal;
  const results = await prepareFavoriteSync(
    videos,
    true,
    async id => {
      assert.notEqual(id, 'BV3');
      return id === 'BV1'
        ? [
            { cid: 1, page: 1, part: '第一集' },
            { cid: 2, page: 2, part: '第二集' },
          ]
        : [{ cid: 3, page: 1, part: '单集' }];
    },
    signal,
    () => {},
  );
  assert.deepEqual(
    results.map(x => [x.bvid, x.cid, x.title]),
    [
      ['BV1', 1, '第一集'],
      ['BV1', 2, '第二集'],
      ['BV2', undefined, '视频二'],
      ['BV3', undefined, '失效视频'],
    ],
  );
  assert.equal(results[3].unavailable, true);
  assert.equal(results[0].mainTrackTitle, '视频一');
  assert.deepEqual(
    await prepareFavoriteSync(
      videos,
      false,
      () => {
        throw new Error('不应读取分 P');
      },
      signal,
      () => {},
    ),
    videos,
  );
});

test('分 P 读取失败或取消时不返回部分结果', async () => {
  const videos = [{ bvid: 'BV1', title: '视频一', author: '甲' }];
  const controller = new AbortController();
  await assert.rejects(
    prepareFavoriteSync(
      videos,
      true,
      async () => [],
      controller.signal,
      () => {},
    ),
    /无法获取/,
  );
  controller.abort();
  await assert.rejects(
    prepareFavoriteSync(
      videos,
      true,
      async () => [],
      controller.signal,
      () => {},
    ),
    /取消/,
  );
});

void test('再次同步复用已展开分 P 和本地编辑，新增视频仍读取分 P', async () => {
  const existing = [
    { bvid: 'BV1', cid: 11, title: '编辑后的第一集', author: '甲' },
    { bvid: 'BV1', cid: 12, title: '第二集', author: '甲' },
    { bvid: 'BV2', title: '编辑后的单曲', author: '乙' },
  ];
  const videos = [
    { bvid: 'BV1', title: '远端视频', author: '甲' },
    { bvid: 'BV2', title: '远端单曲', author: '乙' },
    { bvid: 'BV3', title: '新增视频', author: '丙' },
  ];
  const calls = [];
  const signal = new AbortController().signal;
  const result = await prepareFavoriteSync(videos, true, async id => {
    calls.push(id);
    return [{ cid: 100, page: 1, part: '单集' }];
  }, signal, () => {}, existing);
  assert.deepEqual(calls.sort(), ['BV2', 'BV3']);
  assert.deepEqual(result.map(track => track.title), ['编辑后的第一集', '第二集', '编辑后的单曲', '新增视频']);
  const folded = await prepareFavoriteSync(videos, false, () => { throw new Error('不应读取分 P'); }, signal, () => {}, existing);
  assert.deepEqual(folded.map(track => track.title), ['远端视频', '编辑后的单曲', '新增视频']);
});

void test('已展开视频失效后保留分集和编辑，恢复后重新启用', async () => {
  const existing = [
    { bvid: 'BV1', cid: 11, title: '编辑后的第一集', author: '甲' },
    { bvid: 'BV1', cid: 12, title: '第二集', author: '甲' },
  ];
  const signal = new AbortController().signal;
  const sync = (unavailable, tracks) => prepareFavoriteSync(
    [{ bvid: 'BV1', title: '远端视频', author: '甲', unavailable }],
    true,
    () => { throw new Error('不应重复获取分 P'); },
    signal,
    () => {},
    tracks,
  );
  const invalid = await sync(true, existing);
  assert.deepEqual(invalid.map(track => [track.cid, track.title, track.unavailable]), [
    [11, '编辑后的第一集', true],
    [12, '第二集', true],
  ]);
  const recovered = await sync(undefined, invalid);
  assert.deepEqual(recovered.map(track => [track.cid, track.unavailable]), [[11, undefined], [12, undefined]]);
});

void test('收藏夹提供单 P 数量时无需额外读取分集', async () => {
  const video = { bvid: 'BV1', title: '单集', author: '甲', pageCount: 1 };
  const result = await prepareFavoriteSync([video], true, () => { throw new Error('不应读取分 P'); }, new AbortController().signal, () => {});
  assert.deepEqual(result, [video]);
});

test('刷新只替换未变更的目标歌单，保留偏好，避免覆盖并发修改', async () => {
  const { replaceFavoriteTracks } =
    await import('../src/features/playlist/sync/favorite.ts');
  const tracks = [{ bvid: 'BV1', title: '旧歌', author: '甲' }];
  const playlists = [
    { id: 'one', title: '收藏夹', playerPreference: 'podcast', tracks },
    { id: 'two', title: '其他', tracks: [] },
  ];
  const updated = replaceFavoriteTracks(
    playlists,
    'one',
    JSON.stringify(tracks),
    [],
  );
  assert.deepEqual(updated[0].tracks, []);
  assert.equal(updated[0].playerPreference, 'podcast');
  assert.deepEqual(updated[1], playlists[1]);
  assert.throws(
    () => replaceFavoriteTracks(playlists, 'one', '[]', []),
    /发生变化/,
  );
  assert.throws(
    () => replaceFavoriteTracks(playlists, 'missing', '[]', []),
    /已被删除/,
  );
});

test('合集与系列完整读取分页，缺页时拒绝返回半份列表', async context => {
  const { getCollectionQueue } = await import('../src/bilibili.ts');
  let scenario = 'complete';
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname === '/x/space/fav/season/list') {
      const page = Number(url.searchParams.get('pn'));
      return Response.json({
        code: 0,
        data: {
          info: { title: '合集', media_count: scenario === 'changed' && page === 2 ? 22 : 21 },
          medias: Array.from({ length: page === 1 && scenario !== 'short' ? 20 : 1 }, (_, index) => ({
            bvid: `BV${page === 2 && scenario === 'duplicate' ? 1 : (page - 1) * 20 + index + 1}`,
            title: '歌曲', upper: { name: '作者', mid: 7 },
          })),
        },
      });
    }
    if (url.pathname === '/x/series/series')
      return Response.json({
        code: 0,
        data: { meta: { name: '系列', mid: 7, total: 21 } },
      });
    if (url.pathname === '/x/series/archives') {
      assert.equal(url.searchParams.get('mid'), '7');
      return Response.json({
        code: 0,
        data: { page: { total: 21 }, archives: scenario === 'series-complete'
          ? Array.from({ length: Number(url.searchParams.get('pn')) === 1 ? 20 : 1 }, (_, index) => ({
              bvid: `BV${(Number(url.searchParams.get('pn')) - 1) * 20 + index + 1}`, title: '歌曲',
            }))
          : [] },
      });
    }
    throw new Error(`意外请求 ${url.pathname}`);
  });
  const signal = new AbortController().signal;
  const result = await getCollectionQueue(5, 'collection', signal);
  assert.equal(result.length, 21);
  assert.equal(result[20].bvid, 'BV21');
  assert.equal(result[0].mid, 7);
  for (const value of ['short', 'duplicate', 'changed']) {
    scenario = value;
    await assert.rejects(getCollectionQueue(5, 'collection', signal), /未完整返回/);
  }
  await assert.rejects(getCollectionQueue(6, 'series', signal), /未完整返回/);
  scenario = 'series-complete';
  const series = await getCollectionQueue(6, 'series', signal);
  assert.equal(series.length, 21);
  assert.equal(series[20].mid, 7);
});

test('远端首次同步与重复同步均防止并发覆盖', () => {
  const track = { bvid: 'BV1', title: '歌曲', author: '作者' };
  assert.deepEqual(commitRemoteTracks([], 'remote', '歌单', [track], null), [
    { id: 'remote', title: '歌单', tracks: [track] },
  ]);
  assert.deepEqual(commitRemoteTracks([], 'empty', '空收藏夹', [], null), [
    { id: 'empty', title: '空收藏夹', tracks: [] },
  ]);
  const metadata = { description: '远端简介', coverUrl: 'https://example.test/cover', remoteSource: { type: 'favorite', id: 42 } };
  assert.deepEqual(commitRemoteTracks([], 'new', '远端歌单', [track], null, metadata), [
    { ...metadata, id: 'new', title: '远端歌单', tracks: [track] },
  ]);
  const current = [
    {
      id: 'remote',
      title: '自定义名称',
      description: '本地简介',
      coverUrl: 'local://cover',
      tracks: [track],
      playerPreference: 'podcast',
    },
  ];
  assert.throws(
    () => commitRemoteTracks(current, 'remote', '远端名称', [], null),
    /已创建/,
  );
  assert.throws(
    () => commitRemoteTracks(current, 'remote', '远端名称', [], '[]'),
    /发生变化/,
  );
  const result = commitRemoteTracks(
    current,
    'remote',
    '远端名称',
    [],
    JSON.stringify([track]),
    metadata,
  );
  assert.equal(result[0].title, '自定义名称');
  assert.equal(result[0].description, '本地简介');
  assert.equal(result[0].coverUrl, 'local://cover');
  assert.equal(result[0].playerPreference, 'podcast');
  assert.deepEqual(result[0].tracks, []);
});
