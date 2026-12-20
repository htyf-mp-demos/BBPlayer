import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rollbackCommentLike, updateCommentLike } from '../src/features/comments/comment-like.ts';

void test('评论点赞立即更新，失败回滚且不覆盖已经改变的状态', () => {
  const comment = { rpid: 1, action: 0, like: 5, text: '评论' };
  const liked = updateCommentLike(comment, 1, 0, 1);
  assert.deepEqual(liked, { ...comment, action: 1, like: 6 });
  assert.deepEqual(updateCommentLike(liked, 1, 1, 0), comment);
  assert.equal(updateCommentLike(comment, 2, 0, 1), comment);
  assert.equal(updateCommentLike(comment, 1, 1, 0), comment);
  assert.equal(updateCommentLike({ ...liked, like: 0 }, 1, 1, 0).like, 0);
});

void test('失败时准确还原异常零计数，并保留刷新后的新状态', () => {
  const original = { rpid: 1, action: 1, like: 0 };
  const optimistic = updateCommentLike(original, 1, 1, 0);
  assert.deepEqual(rollbackCommentLike(optimistic, original, 1, 0), original);
  const refreshed = { ...optimistic, like: 8 };
  assert.equal(rollbackCommentLike(refreshed, original, 1, 0), refreshed);
  assert.equal(rollbackCommentLike({ ...optimistic, rpid: 2 }, original, 1, 0).rpid, 2);
});
