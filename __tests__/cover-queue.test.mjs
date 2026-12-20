import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCoverQueue } from '../src/downloads/cover-queue.ts';

test('封面任务串行，移除时取消并等待写入完成后再删除', async () => {
  const started = [], removed = [];
  let finishFirst;
  let wasAborted = false;
  const queue = createCoverQueue({
    cache: async (task, signal) => {
      started.push(task.id);
      if (task.id === 'a') await new Promise(resolve => { finishFirst = resolve; });
      if (task.id === 'a') wasAborted = signal.aborted;
      return !signal.aborted;
    },
    remove: async id => { removed.push(id); },
  });
  const a = { id: 'a', state: 'completed' }, b = { id: 'b', state: 'completed' };
  queue.sync([a, b]);
  await Promise.resolve();
  assert.deepEqual(started, ['a']);
  queue.sync([b]);
  const removal = queue.remove('a');
  assert.deepEqual(removed, []);
  finishFirst();
  await removal;
  assert.equal(wasAborted, true);
  assert.deepEqual(removed, ['a']);
  await Promise.resolve();
  assert.deepEqual(started, ['a', 'b']);
});

test('失败的封面可手动重试，已成功的封面不会重复处理', async () => {
  const calls = [];
  let attempt = 0;
  const queue = createCoverQueue({
    cache: async task => { calls.push(task.id); return task.id === 'a' || ++attempt > 1; },
    remove: async () => {},
  });
  queue.sync([{ id: 'a', state: 'completed' }, { id: 'b', state: 'completed' }]);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(queue.snapshot(), { total: 2, succeeded: 1, failed: 1, busy: false });
  queue.retry();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(queue.snapshot(), { total: 2, succeeded: 2, failed: 0, busy: false });
  assert.deepEqual(calls, ['a', 'b', 'b']);
});
