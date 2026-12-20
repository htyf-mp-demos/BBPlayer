import test from 'node:test';
import assert from 'node:assert/strict';
import { loudnessVolume } from '../src/features/player/utils/loudness.ts';

void test('响度均衡只衰减高于目标的歌曲，关闭或无数据时保持原音量', () => {
  assert.equal(loudnessVolume(undefined, true), 1);
  assert.equal(loudnessVolume(NaN, true), 1);
  assert.equal(loudnessVolume(0, true), 1);
  assert.equal(loudnessVolume(-20, true), 1);
  assert.equal(loudnessVolume(-14, true), 1);
  assert.ok(Math.abs(loudnessVolume(-8, true) - Math.pow(10, -6 / 20)) < 1e-10);
  assert.equal(loudnessVolume(-8, false), 1);
});
