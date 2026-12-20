import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeSyncFailures, putSyncFailure } from '../src/shared/sync-failures.ts';

void test('失败记录按操作版本、类型、账号及歌单匹配待同步队列', () => {
  const first = { id: '1', accountId: 'a', shareId: 'p', kind: 'add', operationAt: 100 };
  const otherAccount = { ...first, accountId: 'b' };
  const otherList = { ...first, shareId: 'q' };
  const otherKind = { ...first, kind: 'remove' };
  const replaced = { ...first, id: '2' };
  const failures = [first, otherAccount, otherList, otherKind, replaced];
  assert.deepEqual(activeSyncFailures(failures, [first, otherAccount, otherKind]), [first, otherAccount, otherKind]);
  assert.deepEqual(activeSyncFailures(failures, []), []);
  assert.deepEqual(putSyncFailure(failures, { ...first, operationAt: 200 }), [otherAccount, otherList, otherKind, replaced, { ...first, operationAt: 200 }]);
});
