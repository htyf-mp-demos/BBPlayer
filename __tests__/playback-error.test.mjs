import test from 'node:test';
import assert from 'node:assert/strict';
import { playbackErrorMessage } from '../src/features/player/utils/playbackError.ts';

void test('播放错误只展示可识别的错误域和错误码，不暴露其他信息', () => {
  assert.equal(playbackErrorMessage({ domain: 'NSURLErrorDomain', code: -1102 }), '音频流播放失败，请重试（NSURLErrorDomain -1102）');
  assert.equal(playbackErrorMessage({ domain: 'AVFoundationErrorDomain', code: -11828 }), '音频流播放失败，请重试（AVFoundationErrorDomain -11828）');
  assert.equal(playbackErrorMessage({ domain: 'https://example.com/signed', code: -1 }), '音频流播放失败，请重试');
  assert.equal(playbackErrorMessage({ domain: 'NSURLErrorDomain', code: NaN }), '音频流播放失败，请重试');
  assert.equal(playbackErrorMessage(null), '音频流播放失败，请重试');
  assert.equal(playbackErrorMessage(undefined), '音频流播放失败，请重试');
  assert.equal(playbackErrorMessage('https://example.invalid/private-token'), '音频流播放失败，请重试');
  assert.equal(playbackErrorMessage({ domain: 'NSURLErrorDomain', code: '-1102' }), '音频流播放失败，请重试');
});
