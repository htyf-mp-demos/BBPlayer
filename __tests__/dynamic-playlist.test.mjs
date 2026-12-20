import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expandDynamicPlaylists } from '../src/dynamic-playlist.ts';

test('动态歌单按源顺序合并并按视频和分 P 去重，源变更即时生效', () => {
  const first = {
    id: 'a',
    title: 'A',
    tracks: [
      { bvid: 'BV1', cid: 1, title: '一', author: '人' },
      { bvid: 'BV2', title: '二', author: '人' },
    ],
  };
  const second = {
    id: 'b',
    title: 'B',
    tracks: [
      { bvid: 'BV1', cid: 1, title: '重复', author: '人' },
      { bvid: 'BV1', cid: 2, title: '分 P', author: '人' },
    ],
  };
  const dynamic = { id: 'd', title: '合并', sourceIds: ['b', 'a'], tracks: [] };
  const result = expandDynamicPlaylists([first, second, dynamic]);
  assert.deepEqual(
    result[2].tracks.map(track => track.title),
    ['重复', '分 P', '二'],
  );
  assert.equal(dynamic.tracks.length, 0);
  assert.deepEqual(
    expandDynamicPlaylists([first, dynamic])[1].tracks.map(
      track => track.title,
    ),
    ['一', '二'],
  );
});

test('动态歌单不展开嵌套动态歌单或其他账号的共享副本', () => {
  const shared = {
    id: 's',
    title: '共享',
    shareId: 'x',
    shareAccountId: 'owner',
    tracks: [{ bvid: 'BV1', title: '歌', author: '人' }],
  };
  const nested = { id: 'n', title: '嵌套', sourceIds: ['s'], tracks: [] };
  const merged = { id: 'd', title: '合并', sourceIds: ['n', 's'], tracks: [] };
  assert.equal(
    expandDynamicPlaylists([shared, nested, merged], 'other')[2].tracks.length,
    0,
  );
  assert.equal(
    expandDynamicPlaylists([shared, nested, merged], 'owner')[2].tracks.length,
    1,
  );
});
