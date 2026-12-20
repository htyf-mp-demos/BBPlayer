import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playlistSummary } from '../src/features/playlist/local/summary.ts';

void test('歌单统计有效歌曲时长，支持数字和搜索结果的时间文本', () => {
  const result = playlistSummary([
    { duration: 3590 }, { duration: '01:10' }, { duration: '1:02:03', unavailable: true },
    { duration: 'bad' }, { duration: '1:99' },
  ]);

  assert.equal(result, '5 首 ( 1 首失效) 歌曲 • 共 1 小时 1 分钟');
  assert.equal(playlistSummary([]), '0 首歌曲 • 共 0 分钟');
});
