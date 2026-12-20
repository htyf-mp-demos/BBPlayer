import test from 'node:test';
import assert from 'node:assert/strict';
import { isCurrentSource, normalizeMediaUri, shouldRefreshFailedSource } from '../src/features/player/utils/sourceIdentity.ts';

void test('规范化 HTTPS 协议但不改动路径、查询和本地文件', () => {
  assert.equal(normalizeMediaUri('HTTPS://example.invalid/A?Token=Case%2FValue'), 'https://example.invalid/A?Token=Case%2FValue');
  assert.equal(normalizeMediaUri('HTTP://example.invalid/A'), 'http://example.invalid/A');
  assert.equal(normalizeMediaUri('file:///A'), 'file:///A');
  assert.equal(normalizeMediaUri('https://example.invalid/a'), 'https://example.invalid/a');
});

void test('使用较久的在线音源失败时重新解析，本地文件继续走原有回退', () => {
  const loadedAt = 1_000;
  assert.equal(shouldRefreshFailedSource('https://example.invalid/audio', loadedAt, loadedAt + 599_999), false);
  assert.equal(shouldRefreshFailedSource('HTTPS://example.invalid/audio', loadedAt, loadedAt + 600_000), true);
  assert.equal(shouldRefreshFailedSource('file:///audio.m4a', loadedAt, loadedAt + 600_000), false);
  assert.equal(shouldRefreshFailedSource('https://example.invalid/audio', loadedAt, loadedAt - 1), false);
});

void test('忽略旧曲目、旧分 P 和旧音源的延迟事件', () => {
  const current = { bvid: 'BV1', cid: 42, url: 'https://example.invalid/a', request: new AbortController() };

  assert.equal(isCurrentSource({ ...current }, current), true);
  assert.equal(isCurrentSource({ ...current, bvid: 'BV2' }, current), false);
  assert.equal(isCurrentSource({ ...current, cid: 43 }, current), false);
  assert.equal(isCurrentSource({ ...current, url: 'https://example.invalid/b' }, current), false);
  assert.equal(isCurrentSource({ ...current, request: new AbortController() }, current), false);
  current.request.abort();
  assert.equal(isCurrentSource({ ...current }, current), false);
  assert.equal(isCurrentSource({}, {}), false);
});
