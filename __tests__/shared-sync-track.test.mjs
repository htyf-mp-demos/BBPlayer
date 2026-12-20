import assert from 'node:assert/strict';
import { test } from 'node:test';
import { syncTrackChange } from '../src/shared/sync-track-change.ts';
import { addSharedTracks, getChanges, planSharedReorderRelative, removeSharedTracks, reorderSharedTrack, sharedVideos } from '../src/shared/api.ts';

const existing = { bvid: 'BV1', title: '一', author: 'A', sharedSortKey: 'a0' };
const added = { bvid: 'BV2', title: '二', author: 'B' };
const item = { id: 'op', accountId: 'u', shareId: 'p', operationAt: 123, tracks: [existing, added] };
const response = { tracks: [], metadata: null, server_time: 100, has_more: false };

function dependencies() {
  const writes = [];
  return {
    writes,
    isCurrent: () => true,
    getChanges: async () => response,
    videos: () => [existing],
    add: async (operation, tracks, top) => writes.push({ operation, tracks, top }),
    remove: async operation => writes.push({ operation }),
    planReorder: () => ({ track_unique_key: 'k', sort_key: 'a1' }),
    reorder: async (operation, plan) => writes.push({ operation, plan }),
  };
}

void test('离线添加重试会去重并保留操作时间', async () => {
  const deps = dependencies();
  assert.equal(await syncTrackChange({ kind: 'add', item }, deps), 'applied');
  assert.deepEqual(deps.writes, [{ operation: item, tracks: [added], top: 'a0' }]);
});

void test('请求失败不确认操作，重试可成功；不完整拉取不会写入', async () => {
  const deps = dependencies();
  deps.remove = async () => { throw new Error('离线'); };
  await assert.rejects(syncTrackChange({ kind: 'remove', item }, deps), /离线/);
  deps.remove = async operation => deps.writes.push({ operation });
  assert.equal(await syncTrackChange({ kind: 'remove', item }, deps), 'applied');
  deps.getChanges = async () => ({ ...response, has_more: true });
  await assert.rejects(syncTrackChange({ kind: 'add', item }, deps), /尚未完整/);
  assert.equal(deps.writes.length, 1);
});

void test('恢复备份或切换账号后，等待中的拉取不会再发出修改', async () => {
  const deps = dependencies();
  let active = true;
  deps.isCurrent = () => active;
  deps.getChanges = async () => { active = false; return response; };
  assert.equal(await syncTrackChange({ kind: 'add', item }, deps), 'canceled');
  assert.deepEqual(deps.writes, []);
});

void test('排序目标已删除时不发送修改，且请求完成后取消不会确认', async () => {
  const deps = dependencies();
  const reorder = { ...item, sourceKey: 'one', targetKey: 'two', placement: 'before', orderedKeys: [] };
  deps.planReorder = () => null;
  assert.equal(await syncTrackChange({ kind: 'reorder', item: reorder }, deps), 'applied');
  assert.deepEqual(deps.writes, []);
  let active = true;
  deps.isCurrent = () => active;
  deps.remove = async () => { active = false; };
  assert.equal(await syncTrackChange({ kind: 'remove', item }, deps), 'canceled');
});

void test('真实 API 适配器在断网后依序重放添加、排序和移除', async context => {
  const remote = new Map([
    ['bilibili::BV1', { unique_key: 'bilibili::BV1', title: '一', artist_name: 'A', bilibili_bvid: 'BV1', sort_key: 'a1' }],
    ['bilibili::BV2', { unique_key: 'bilibili::BV2', title: '二', artist_name: 'B', bilibili_bvid: 'BV2', sort_key: 'a0' }],
  ]);
  const sent = [];
  let offline = true;
  context.mock.method(globalThis, 'fetch', async (_url, options) => {
    if (offline) throw new Error('断网');
    if (options.method === 'GET') return Response.json({ metadata: null, server_time: 1000, has_more: false, tracks: [...remote.values()].map(({ sort_key, ...track }) => ({ op: 'upsert', sort_key, track })) });
    const { changes } = JSON.parse(options.body);
    for (const change of changes) {
      sent.push(change);
      if (change.op === 'upsert') remote.set(change.track.unique_key, { ...change.track, sort_key: change.sort_key });
      if (change.op === 'remove') remote.delete(change.track_unique_key);
      if (change.op === 'reorder') remote.get(change.track_unique_key).sort_key = change.sort_key;
    }
    return Response.json({ applied_at: 1000 });
  });
  const signal = new AbortController().signal;
  const deps = {
    isCurrent: () => true,
    getChanges: id => getChanges(id, 'token', signal),
    videos: sharedVideos,
    add: (entry, tracks, top) => addSharedTracks(entry.shareId, tracks, top, 'token', signal, entry.operationAt),
    remove: entry => removeSharedTracks(entry.shareId, entry.tracks, 'token', signal, entry.operationAt),
    planReorder: (tracks, entry) => planSharedReorderRelative(tracks, entry.sourceKey, entry.targetKey, entry.placement),
    reorder: (entry, plan) => reorderSharedTrack(entry.shareId, plan.track_unique_key, plan.sort_key, 'token', signal, entry.operationAt),
  };
  const third = { bvid: 'BV3', title: '三', author: 'C' };
  const add = { ...item, tracks: [third], operationAt: 101 };
  await assert.rejects(syncTrackChange({ kind: 'add', item: add }, deps), /断网/);
  assert.equal(sent.length, 0);
  offline = false;
  assert.equal(await syncTrackChange({ kind: 'add', item: add }, deps), 'applied');
  const reorder = { ...item, sourceKey: 'bilibili::BV3', targetKey: 'bilibili::BV2', placement: 'after', orderedKeys: [], operationAt: 102 };
  assert.equal(await syncTrackChange({ kind: 'reorder', item: reorder }, deps), 'applied');
  assert.equal(await syncTrackChange({ kind: 'remove', item: { ...item, tracks: [existing], operationAt: 103 } }, deps), 'applied');
  assert.deepEqual(sent.map(change => [change.op, change.operation_at]), [['upsert', 101], ['reorder', 102], ['remove', 103]]);
  assert.deepEqual(sharedVideos(await getChanges('p', 'token', signal)).map(track => track.bvid), ['BV2', 'BV3']);
});
