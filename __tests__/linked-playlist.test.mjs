import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findLinkedPlaylist } from '../src/features/playlist/sync/linkedPlaylist.ts';

void test('按远端来源查找关联歌单并兼容旧 ID，不误关联其他来源', () => {
  const legacy = { id: 'bilibili:favorite:42' };
  const other = { id: 'bilibili:collection:42', remoteSource: { type: 'series', id: 42 } };
  const linked = { id: 'restored', remoteSource: { type: 'favorite', id: 42 } };
  assert.equal(findLinkedPlaylist([legacy, linked], 'favorite', 42), linked);
  assert.equal(findLinkedPlaylist([legacy], 'favorite', 42), legacy);
  assert.equal(findLinkedPlaylist([other], 'collection', 42), undefined);
  assert.equal(findLinkedPlaylist([linked], 'favorite', 43), undefined);
});
