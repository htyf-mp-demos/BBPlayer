import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePlayRecord } from '../src/history.ts';

test('播放历史按原版位置和完成阈值生成', () => {
  const video = { bvid: 'BV1', title: '歌曲', author: 'UP' };
  const partial = makePlayRecord(video, 42, 40.9, 100, 200000);
  assert.equal(partial.startTime, 160000);
  assert.equal(partial.durationPlayed, 40);
  assert.equal(partial.completed, false);
  assert.equal(makePlayRecord(video, 42, 98, 100, 200000).completed, true);
  assert.equal(makePlayRecord(video, 42, 120, 100, 200000).durationPlayed, 100);
});

test('恢复播放检查点使用最后记录时间与稳定会话编号', async () => {
  const { recordFromSession } = await import('../src/history.ts');
  const record = recordFromSession({
    id: 'session-1',
    video: { bvid: 'BV1', title: '歌', author: 'UP' },
    cid: 42,
    position: 30,
    duration: 100,
    updatedAt: 100000,
  });
  assert.equal(record.id, 'session-1');
  assert.equal(record.startTime, 70000);
  assert.equal(record.durationPlayed, 30);
});

test('按本地日期分组并仅统计完整播放次数', async () => {
  const { groupHistoryByDate, completedPlayCounts } =
    await import('../src/history.ts');
  const video = { bvid: 'BV1', title: '歌', author: 'UP' };
  const records = [
    {
      ...makePlayRecord(video, 1, 100, 100, new Date(2026, 2, 3, 12).getTime()),
      startTime: new Date(2026, 2, 3, 12).getTime(),
    },
    {
      ...makePlayRecord(video, 1, 10, 100, new Date(2026, 2, 3, 13).getTime()),
      startTime: new Date(2026, 2, 3, 13).getTime(),
    },
    {
      ...makePlayRecord(video, 2, 100, 100, new Date(2026, 2, 2, 12).getTime()),
      startTime: new Date(2026, 2, 2, 12).getTime(),
    },
  ];
  assert.deepEqual(
    groupHistoryByDate(records).map(([date, entries]) => [
      date,
      entries.length,
    ]),
    [
      ['2026-03-03', 2],
      ['2026-03-02', 1],
    ],
  );
  assert.deepEqual(
    completedPlayCounts(records).map(item => [item.cid, item.count]),
    [
      [1, 1],
      [2, 1],
    ],
  );
});

test('历史分 P 精确匹配，失效分 P 不回退到首集', async () => {
  const { findHistoryPart } = await import('../src/history.ts');
  const parts = [{ cid: 10 }, { cid: 20 }];
  assert.equal(findHistoryPart(parts, 20), parts[1]);
  assert.equal(findHistoryPart(parts, 30), undefined);
});

test('单日统计合并同一分 P 并保留未完整播放，总排行时长仅统计完整播放', async () => {
  const { dailyPlayCounts, historyDuration } =
    await import('../src/history.ts');
  const video = { bvid: 'BV1', title: '歌', author: 'UP' };
  const records = [
    {
      video,
      cid: 1,
      startTime: 1,
      durationPlayed: 10,
      duration: 100,
      completed: false,
    },
    {
      video,
      cid: 1,
      startTime: 2,
      durationPlayed: 100,
      duration: 100,
      completed: true,
    },
    {
      video,
      cid: 2,
      startTime: 3,
      durationPlayed: 50,
      duration: 50,
      completed: true,
    },
  ];
  assert.deepEqual(
    dailyPlayCounts(records).map(item => [item.cid, item.count]),
    [
      [1, 2],
      [2, 1],
    ],
  );
  assert.equal(historyDuration(records), 250);
  assert.equal(historyDuration(records, true), 150);
});

test('最近常听按 14 天内实际播放时长排序，分 P 独立统计', async () => {
  const { recentMostPlayed } = await import('../src/history.ts');
  const now = new Date(2026, 10, 29, 12).getTime();
  const day = 86400000;
  const video = { bvid: 'BV1', title: '歌', author: 'UP' };
  const record = (cid, age, durationPlayed) => ({
    video,
    cid,
    startTime: now - age * day,
    durationPlayed,
    completed: false,
  });
  const result = recentMostPlayed(
    [record(1, 1, 20), record(1, 3, 30), record(2, 14, 60), record(1, 15, 500)],
    now,
  );
  assert.deepEqual(
    result.map(item => [item.cid, item.totalDuration]),
    [
      [2, 60],
      [1, 50],
    ],
  );
  assert.equal(recentMostPlayed([record(1, 1, 20)], now, 14, 0).length, 0);
});

void test('历史排行保留分 P 时长并兼容旧记录缺失或无效时长', async () => {
  const { completedPlayCounts, dailyPlayCounts, historyTrackDuration } = await import('../src/history.ts');
  const video = { bvid: 'BV1', title: '分集', author: 'UP' };
  const records = [
    { video, cid: 101, startTime: 3, durationPlayed: 10, duration: -1, completed: true },
    { video, cid: 101, startTime: 2, durationPlayed: 180, duration: 180, completed: true },
    { video, cid: 102, startTime: 1, durationPlayed: 10, completed: false },
  ];
  assert.deepEqual(dailyPlayCounts(records).map(item => [item.cid, item.count, item.duration]), [[101, 2, 180], [102, 1, undefined]]);
  assert.deepEqual(completedPlayCounts(records).map(item => [item.cid, item.count, item.duration]), [[101, 2, 180]]);
  assert.equal(historyTrackDuration(180), '03:00');
  assert.equal(historyTrackDuration(3601), '01:00:01');
  assert.equal(historyTrackDuration(undefined), undefined);
  assert.equal(historyTrackDuration(-1), undefined);
});
