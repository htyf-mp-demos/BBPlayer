import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sortPinnedPlaylists } from '../src/features/library/local/pinned.ts';

void test('置顶歌单优先，同组按修改时间倒序，旧数据稳定排序', () => {
  const items = [
    { id: 'old-a' }, { id: 'new', updatedAt: 200 },
    { id: 'pin-old', isPinned: true, updatedAt: 100 },
    { id: 'old-b' }, { id: 'pin-new', isPinned: true, updatedAt: 300 },
  ];
  assert.deepEqual(sortPinnedPlaylists(items).map(item => item.id), ['pin-new', 'pin-old', 'new', 'old-a', 'old-b']);
  assert.deepEqual(items.map(item => item.id), ['old-a', 'new', 'pin-old', 'old-b', 'pin-new']);
});

void test('仅实际编辑更新歌单时间，并保留显式导入的时间', async () => {
  const { playlistSnapshots, stampPlaylistChanges } = await import('../src/features/library/local/pinned.ts');
  const items = [{ id: 'one', title: '一', updatedAt: 10 }, { id: 'two', title: '二', updatedAt: 20 }];
  const before = playlistSnapshots(items);
  items[0].title = '新名称';
  const next = stampPlaylistChanges([...items, { id: 'new', title: '新歌单' }, { id: 'imported', title: '导入', updatedAt: 5 }], before, 100);
  assert.deepEqual(next.map(item => item.updatedAt), [100, 20, 100, 5]);
  assert.equal(stampPlaylistChanges([{ ...next[0], updatedAt: 42 }], playlistSnapshots([next[0]]), 200)[0].updatedAt, 42);
});
