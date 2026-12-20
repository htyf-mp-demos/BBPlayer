import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findResumePartIndex } from '../src/features/playlist/resume/resumePart.ts';

test('分 P 续播优先当前曲目，历史未完成继续本集，完成后进入下一集', () => {
  const parts = [
    { uniqueKey: 'p1', bilibiliMetadata: { cid: 1 } },
    { uniqueKey: 'p2', bilibiliMetadata: { cid: 2 } },
    { uniqueKey: 'p3', bilibiliMetadata: { cid: 3 } },
  ];
  assert.equal(
    findResumePartIndex(parts, 'p2', { cid: 1, completed: true }),
    1,
  );
  assert.equal(
    findResumePartIndex(parts, undefined, { cid: 1, completed: false }),
    0,
  );
  assert.equal(
    findResumePartIndex(parts, undefined, { cid: 1, completed: true }),
    1,
  );
  assert.equal(
    findResumePartIndex(parts, undefined, { cid: 3, completed: true }),
    -1,
  );
  assert.equal(
    findResumePartIndex(parts, undefined, { cid: 99, completed: false }),
    -1,
  );
  assert.equal(findResumePartIndex(parts, undefined, null), -1);
});
