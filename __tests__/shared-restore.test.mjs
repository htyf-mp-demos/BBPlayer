import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restoreSharedMemberships } from '../src/shared/restore.ts';

test('登录恢复云歌单只添加缺失副本，失败不会影响其他歌单', async () => {
  const original = { id: 'existing', title: '本地编辑', tracks: [], shareId: 'one', shareAccountId: 'account', shareRole: 'subscriber' };
  const other = { id: 'other', title: '另一账号', tracks: [], shareId: 'two', shareAccountId: 'other', shareRole: 'owner' };
  let items = [original, other];
  const requested = [];
  const result = await restoreSharedMemberships('account', {
    list: async () => ['one', 'two', 'broken'].map(id => ({ id, title: id, role: 'subscriber' })),
    changes: async id => {
      requested.push(id);
      if (id === 'broken') throw new Error('网络失败');
      return { metadata: { title: `远端 ${id}` }, tracks: [], server_time: 123, has_more: false };
    },
    isCurrent: () => true,
    read: () => items,
    update: transform => { items = transform(items); },
  });
  assert.deepEqual(result, { restored: 1, failed: 1 });
  assert.deepEqual(requested, ['two', 'broken']);
  assert.deepEqual(items[0], original);
  assert.deepEqual(items[1], other);
  assert.equal(items[2].title, '远端 two');
  assert.equal(items[2].shareAccountId, 'account');
});

test('请求期间新建的本地副本不会被云端恢复覆盖', async () => {
  let items = [];
  const local = { id: 'local', title: '并发创建', tracks: [], shareId: 'one', shareAccountId: 'account', shareRole: 'subscriber' };
  const result = await restoreSharedMemberships('account', {
    list: async () => [{ id: 'one', title: '云端', role: 'subscriber' }],
    changes: async () => { items = [local]; return { metadata: { title: '云端' }, tracks: [], server_time: 123, has_more: false }; },
    isCurrent: () => true,
    read: () => items,
    update: transform => { items = transform(items); },
  });
  assert.deepEqual(result, { restored: 0, failed: 0 });
  assert.deepEqual(items, [local]);
});

test('请求期间切换账号不会写入旧账号的云歌单', async () => {
  let current = true;
  let writes = 0;
  const result = await restoreSharedMemberships('account', {
    list: async () => [{ id: 'one', title: '歌单', role: 'editor' }],
    changes: async () => { current = false; return { metadata: null, tracks: [], server_time: 123, has_more: false }; },
    isCurrent: () => current,
    read: () => [],
    update: () => { writes++; },
  });
  assert.deepEqual(result, { restored: 0, failed: 0 });
  assert.equal(writes, 0);
});

test('变更响应没有元数据时保留参与列表提供的描述和封面', async () => {
  let items = [];
  await restoreSharedMemberships('account', {
    list: async () => [{ id: 'one', title: '歌单', role: 'subscriber', description: '描述', coverUrl: 'https://example.invalid/cover.png' }],
    changes: async () => ({ metadata: null, tracks: [], server_time: 123, has_more: false }),
    isCurrent: () => true,
    read: () => items,
    update: transform => { items = transform(items); },
  });
  assert.equal(items[0].description, '描述');
  assert.equal(items[0].coverUrl, 'https://example.invalid/cover.png');
});
