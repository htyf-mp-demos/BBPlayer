import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  sortTracks,
  parsePlaylistSortId,
  getPlaylistSortId,
  movePlaylistTrack,
} from '../src/features/playlist/local/sort.ts';

test('手动移动保留其他分 P 顺序且不修改输入', () => {
  const tracks = ['BV1:1', 'BV1:2', 'BV2:3'];
  assert.deepEqual(movePlaylistTrack(tracks, 0, 2), [
    'BV1:2',
    'BV2:3',
    'BV1:1',
  ]);
  assert.deepEqual(movePlaylistTrack(tracks, 2, 0), [
    'BV2:3',
    'BV1:1',
    'BV1:2',
  ]);
  assert.equal(movePlaylistTrack(tracks, 0, 3), null);
  assert.deepEqual(tracks, ['BV1:1', 'BV1:2', 'BV2:3']);
});

test('歌单排序稳定、忽略标题标点且不改写自定义顺序', () => {
  const tracks = [
    { bvid: 'a', title: '【歌曲】10', author: '乙', duration: '1:20' },
    { bvid: 'b', title: '歌曲2', author: '甲', duration: 12 },
    { bvid: 'c', title: '歌曲2', author: '甲', duration: '0:12' },
  ];
  const sort = parsePlaylistSortId('title:asc');
  assert.equal(getPlaylistSortId(sort), 'title:asc');
  assert.deepEqual(
    sortTracks(tracks, sort).map(track => track.bvid),
    ['b', 'c', 'a'],
  );
  assert.deepEqual(
    sortTracks(tracks, { field: 'duration', order: 'desc' }).map(
      track => track.bvid,
    ),
    ['a', 'b', 'c'],
  );
  assert.deepEqual(
    tracks.map(track => track.bvid),
    ['a', 'b', 'c'],
  );
  assert.deepEqual(parsePlaylistSortId('invalid'), {
    field: 'custom',
    order: 'asc',
  });
});
