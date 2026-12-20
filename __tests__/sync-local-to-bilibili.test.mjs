import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diffBilibiliVideos, syncBilibiliVideos } from '../src/features/playlist/sync/local-to-bilibili.ts';

void test('镜像比较以视频去重并区分新增和远端多余项', () => {
  assert.deepEqual(diffBilibiliVideos(['a', 'a', 'b'], ['b', 'c', 'c']), { toAdd: ['a'], toRemove: ['c'] });
});

void test('逐首添加并按二十首分批移除，添加失败时保留远端内容', async () => {
  const events = [];
  const opts = { toAdd: ['a', 'b'], toRemove: Array.from({ length: 21 }, (_, i) => String(i)), add: async id => { events.push(`add:${id}`); }, remove: async ids => { events.push(`remove:${ids.length}`); }, delay: async () => {}, isCurrent: () => true, onProgress: () => {} };
  assert.deepEqual(await syncBilibiliVideos(opts), { canceled: false, completed: 23, failedAdditions: [] });
  assert.deepEqual(events, ['add:a', 'add:b', 'remove:20', 'remove:1']);
  events.length = 0;
  const result = await syncBilibiliVideos({ ...opts, add: async id => { if (id === 'a') throw Error('offline'); } });
  assert.deepEqual(result.failedAdditions, ['a']);
  assert.deepEqual(events, []);
});

void test('账号变更或取消后不发起后续写入', async () => {
  let current = true;
  const events = [];
  const result = await syncBilibiliVideos({ toAdd: ['a', 'b'], toRemove: ['c'], add: async id => { events.push(id); current = false; }, remove: async () => events.push('remove'), delay: async () => {}, isCurrent: () => current, onProgress: () => {} });
  assert.equal(result.canceled, true);
  assert.deepEqual(events, ['a']);
});

void test('删除批次失败时报告错误并停止后续批次', async () => {
  const batches = [];
  await assert.rejects(syncBilibiliVideos({
    toAdd: [],
    toRemove: Array.from({ length: 41 }, (_, i) => String(i)),
    add: async () => {},
    remove: async ids => { batches.push(ids); if (batches.length === 2) throw new Error('删除失败'); },
    delay: async () => {},
    isCurrent: () => true,
    onProgress: () => {},
  }), /删除失败/);
  assert.deepEqual(batches.map(batch => batch.length), [20, 20]);
});
