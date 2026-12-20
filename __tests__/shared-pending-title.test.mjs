import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acknowledgeTitle, applyPendingTitles, queueTitle } from '../src/shared/pending-title.ts';

void test('离线重命名按账号和歌单隔离，并保留每个歌单最新修改', () => {
  const first = { id: '1', accountId: 'a', shareId: 's', title: '离线名称' };
  const second = { ...first, id: '2', title: '更新的名称' };
  const other = { id: '3', accountId: 'b', shareId: 's', title: '另一账号' };
  const queue = queueTitle(queueTitle(queueTitle([], first), other), second);
  assert.deepEqual(queue, [other, second]);
  const lists = [
    { id: 'one', shareAccountId: 'a', shareId: 's', title: '服务器名称' },
    { id: 'two', shareAccountId: 'b', shareId: 's', title: '服务器名称' },
    { id: 'local', title: '本地' },
  ];
  assert.deepEqual(applyPendingTitles(lists, queue).map(list => list.title), ['更新的名称', '另一账号', '本地']);
  assert.deepEqual(acknowledgeTitle(queue, first), queue);
  assert.deepEqual(acknowledgeTitle(queue, second), [other]);
});

void test('共享元数据离线覆盖、清空和请求中再次编辑不会丢失', () => {
  const first = { id: '1', accountId: 'a', shareId: 's', title: '一', description: '离线描述', coverUrl: 'https://example.invalid/a.png' };
  const second = { ...first, id: '2', title: '二', description: '', coverUrl: '' };
  const playlist = { title: '远程', description: '旧描述', coverUrl: 'old', shareAccountId: 'a', shareId: 's' };
  const queue = queueTitle([first], second);
  assert.deepEqual(applyPendingTitles([playlist], queue)[0], { ...playlist, title: '二', description: '', coverUrl: '' });
  assert.deepEqual(acknowledgeTitle(queue, first), queue);
  assert.deepEqual(applyPendingTitles([playlist], [{ id: 'legacy', accountId: 'a', shareId: 's', title: '旧队列' }])[0], { ...playlist, title: '旧队列' });
});
