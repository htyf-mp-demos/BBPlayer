import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lyricTime, lyricSeek } from '../src/lyrics/offset.ts';

test('歌词偏移应用于同步与跳转，负位置归零', () => {
  assert.equal(lyricTime(12, 0.5), 11.5);
  assert.equal(lyricSeek(11500, 0.5), 12);
  assert.equal(lyricSeek(100, -0.5), 0);
  assert.equal(lyricTime(12, -0.5), 12.5);
});
