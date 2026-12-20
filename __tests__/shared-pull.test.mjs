import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  sharedPullCursor,
  applySharedChanges,
  commitSharedPull,
} from '../src/shared/pull.ts';

test('共享歌单使用可用游标增量合并并保持本地元数据', () => {
  const old = {
    id: 'local',
    title: '旧标题',
    shareId: 'share',
    shareAccountId: 'a',
    shareUpdatedAt: 10000,
    playerPreference: 'podcast',
    tracks: [
      {
        bvid: 'BV1',
        title: '旧歌',
        author: '甲',
        sharedUniqueKey: 'key1',
        sharedSortKey: 'a0',
      },
    ],
  };
  const changes = {
    metadata: { title: '新标题' },
    tracks: [
      { op: 'delete', track_unique_key: 'key1' },
      {
        op: 'upsert',
        sort_key: 'a1',
        track: { unique_key: 'key2', bilibili_bvid: 'BV2', title: '新歌' },
      },
    ],
    server_time: 12000,
    has_more: false,
  };
  assert.equal(sharedPullCursor(old), 5000);
  const next = applySharedChanges(old, changes, 5000);
  assert.equal(next.title, '新标题');
  assert.equal(next.playerPreference, 'podcast');
  assert.deepEqual(
    next.tracks.map(x => x.bvid),
    ['BV2'],
  );
  assert.equal(next.shareUpdatedAt, 12000);
  assert.deepEqual(commitSharedPull([old], old, next), [next]);
  const modified = { ...old, title: '本地修改' };
  assert.deepEqual(commitSharedPull([modified], old, next), [modified]);
  assert.deepEqual(commitSharedPull([], old, next), []);
});

test('共享同步拒绝分页未完成和倒退时间，旧快照回退全量同步', () => {
  const old = {
    id: 'local',
    title: '歌单',
    shareUpdatedAt: 10,
    tracks: [{ bvid: 'BV1', title: '歌', author: '甲' }],
  };
  assert.equal(sharedPullCursor(old), 0);
  assert.throws(
    () =>
      applySharedChanges(
        old,
        { metadata: null, tracks: [], server_time: 9, has_more: false },
        10,
      ),
    /不完整/,
  );
  assert.throws(
    () =>
      applySharedChanges(
        old,
        { metadata: null, tracks: [], server_time: 11, has_more: true },
        10,
      ),
    /不完整/,
  );
});

test('重叠游标重复接收变更不会重复曲目', () => {
  const old = {
    id: 'one',
    title: '共享',
    shareUpdatedAt: 10000,
    tracks: [
      {
        bvid: 'BV1',
        title: '歌',
        author: '甲',
        sharedUniqueKey: 'key',
        sharedSortKey: 'a0',
      },
    ],
  };
  const change = {
    metadata: null,
    tracks: [
      {
        op: 'upsert',
        sort_key: 'a0',
        track: {
          unique_key: 'key',
          bilibili_bvid: 'BV1',
          title: '歌',
          artist_name: '甲',
        },
      },
    ],
    server_time: 11000,
    has_more: false,
  };
  const next = applySharedChanges(old, change, sharedPullCursor(old));
  assert.equal(next.tracks.length, 1);
  assert.equal(sharedPullCursor(next), 6000);
});

void test('共享元数据增量支持更新、空值清除和未返回字段保留', () => {
  const old = { id: 'local', title: '旧', description: '旧描述', coverUrl: '旧封面', tracks: [] };
  const base = { tracks: [], server_time: 20, has_more: false };
  const updated = applySharedChanges(old, { ...base, metadata: { title: '新', description: '新描述', cover_url: 'https://example.invalid/new.png' } }, 0);
  assert.equal(updated.description, '新描述');
  assert.equal(updated.coverUrl, 'https://example.invalid/new.png');
  const cleared = applySharedChanges(updated, { ...base, metadata: { title: '新', description: null, cover_url: null } }, 0);
  assert.equal(cleared.description, '');
  assert.equal(cleared.coverUrl, '');
  const partial = applySharedChanges(old, { ...base, metadata: { title: '新' } }, 0);
  assert.equal(partial.description, '旧描述');
  assert.equal(partial.coverUrl, '旧封面');
});
