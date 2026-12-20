import assert from 'node:assert/strict';
import test from 'node:test';
import { playbackFallbackKind, resolveProgressiveFallback } from '../src/features/player/utils/progressiveFallback.ts';

test('损坏的本地下载先回退到在线音轨，在线音轨失败后使用渐进式回退', () => {
  assert.equal(playbackFallbackKind(['file:///downloads/track.m4a']), 'online');
  assert.equal(playbackFallbackKind(['https://example.invalid/audio']), 'progressive');
  assert.equal(playbackFallbackKind([]), 'progressive');
});

void test('回退只返回尚未失败的地址，全部重复或请求失败时结束', async () => {
  const signal = new AbortController().signal;
  assert.deepEqual(await resolveProgressiveFallback(signal, ['a'], async () => ['a', 'b']), { status: 'ready', urls: ['b'] });
  assert.deepEqual(await resolveProgressiveFallback(signal, ['a'], async () => ['a']), { status: 'failed' });
  assert.deepEqual(await resolveProgressiveFallback(signal, [], async () => { throw new Error('failed'); }), { status: 'failed' });
});

void test('切歌取消后，迟到的地址和错误都不会启动旧歌曲', async () => {
  for (const reject of [false, true]) {
    const controller = new AbortController();
    let complete;

    const pending = resolveProgressiveFallback(controller.signal, [], () => new Promise((resolve, fail) => {
      complete = () => reject ? fail(new Error('failed')) : resolve(['old-track']);
    }));

    controller.abort();
    complete();
    assert.deepEqual(await pending, { status: 'cancelled' });
  }
});
