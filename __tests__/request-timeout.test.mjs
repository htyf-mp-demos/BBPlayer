import test from 'node:test';
import assert from 'node:assert/strict';
import { withPlaybackTimeout } from '../src/features/player/utils/requestTimeout.ts';

void test('取流超时会结束等待并取消底层请求，即使请求忽略取消', async () => {
  const parent = new AbortController();
  let child;

  const result = withPlaybackTimeout(parent.signal, signal => {
    child = signal;

    return new Promise(() => {});
  }, 10);

  await assert.rejects(result, /超时/);
  assert.equal(child.aborted, true);
  assert.equal(parent.signal.aborted, false);
});

void test('切歌会取消请求，正常结果不会被超时覆盖', async () => {
  const parent = new AbortController();
  let child;

  const result = withPlaybackTimeout(parent.signal, signal => {
    child = signal;

    return new Promise(() => {});
  }, 1000);

  await Promise.resolve();
  parent.abort();
  await assert.rejects(result, /取消/);
  assert.equal(child.aborted, true);
  assert.equal(await withPlaybackTimeout(new AbortController().signal, async () => 'ok', 100), 'ok');
});

void test('可为分 P 请求提供明确的超时提示', async () => {
  await assert.rejects(
    withPlaybackTimeout(new AbortController().signal, () => new Promise(() => {}), 10, '加载分 P 超时，请重试'),
    /加载分 P 超时/,
  );
});
