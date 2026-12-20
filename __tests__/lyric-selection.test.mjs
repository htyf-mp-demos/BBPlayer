import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toggleLyricSelection } from '../src/features/player/utils/lyricSelection.ts';

void test('歌词最多选择五句，取消后可以选择其他句且不修改原集合', () => {
  const original = new Set([0, 1, 2, 3, 4]);
  assert.equal(toggleLyricSelection(original, 5), null);
  const deselected = toggleLyricSelection(original, 2);
  assert.deepEqual([...original], [0, 1, 2, 3, 4]);
  assert.deepEqual([...deselected], [0, 1, 3, 4]);
  assert.deepEqual([...toggleLyricSelection(deselected, 5)], [0, 1, 3, 4, 5]);
});
