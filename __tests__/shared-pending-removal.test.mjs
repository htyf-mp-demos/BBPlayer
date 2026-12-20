import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acknowledgeRemoval, applyPendingRemovals } from '../src/shared/pending-removal.ts';

void test('待同步移除按账号隔离，并保护后续尚未提交的移除', () => {
  const one = { bvid: 'BV1', title: '一', author: 'A', cid: 1, sharedUniqueKey: 'remote-one' };
  const two = { bvid: 'BV2', title: '二', author: 'B', cid: 2 };
  const first = { id: 'first', accountId: 'a', shareId: 's', operationAt: 100, tracks: [one] };
  const second = { id: 'second', accountId: 'a', shareId: 's', operationAt: 101, tracks: [two] };

  const lists = [
    { shareAccountId: 'a', shareId: 's', tracks: [one, two] },
    { shareAccountId: 'b', shareId: 's', tracks: [one, two] },
  ];
  const queue = [first, second];

  assert.deepEqual(applyPendingRemovals(lists, queue).map(list => list.tracks), [[], [one, two]]);
  assert.deepEqual(acknowledgeRemoval(queue, first), [second]);
  assert.deepEqual(applyPendingRemovals(lists, [second])[0].tracks, [one]);
});
