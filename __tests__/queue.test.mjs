import { test } from 'node:test';
import assert from 'node:assert/strict';

test('复制歌单保留顺序、分 P 与元数据，跳过失效项并去除共享关联', async () => {
  const { duplicateLocalPlaylist } = await import('../src/queue.ts');
  const source = {
    id: 'source', title: '原歌单', description: '简介', coverUrl: 'cover',
    shareId: 'shared', shareRole: 'editor', sourceIds: ['a', 'b'], isPinned: true,
    tracks: [
      { bvid: 'BV1', cid: 1, title: '第一集', author: '作者', sharedUniqueKey: 'server-1' },
      { bvid: 'BV2', title: '失效', author: '作者', unavailable: true },
      { bvid: 'BV1', cid: 2, title: '第二集', author: '作者', sharedSortKey: 'server-2' },
    ],
  };
  const copy = duplicateLocalPlaylist(source, 'copy', '原歌单-副本');
  assert.equal(copy.id, 'copy');
  assert.equal(copy.title, '原歌单-副本');
  assert.equal(copy.description, '简介');
  assert.equal(copy.coverUrl, 'cover');
  assert.deepEqual(copy.tracks.map(track => [track.bvid, track.cid]), [['BV1', 1], ['BV1', 2]]);
  assert.equal(copy.tracks[0].sharedUniqueKey, undefined);
  assert.equal(copy.tracks[1].sharedSortKey, undefined);
  assert.equal(copy.shareId, undefined);
  assert.equal(copy.sourceIds, undefined);
  assert.equal(copy.isPinned, undefined);
  copy.tracks.pop();
  assert.equal(source.tracks.length, 3);
});
import { adjacentIndex, nextOnEnd } from '../src/queue.ts';

test('追加队列时保留原随机顺序，并将新歌曲放到遍历顺序末尾', async () => {
  const { appendQueueOrder } = await import('../src/queue.ts');
  const order = [2, 0, 3, 1];
  assert.deepEqual(appendQueueOrder(order, 6), [2, 0, 3, 1, 4, 5]);
  assert.deepEqual(order, [2, 0, 3, 1]);
  assert.equal(appendQueueOrder([0, 0], 3), null);
  assert.equal(appendQueueOrder([1, 2], 3), null);
  assert.equal(appendQueueOrder(order, 4), null);
});

test('拖动目标随滚动变化，并在列表两端限位', async () => {
  const { queueDragTarget, queueScrollDirection } =
    await import('../src/queue.ts');
  assert.equal(queueDragTarget(2, 10, 64, 128, 64), 5);
  assert.equal(queueDragTarget(2, 10, -400, 0, 64), 0);
  assert.equal(queueDragTarget(2, 10, 400, 400, 64), 9);
  assert.equal(queueScrollDirection(10, 320, 64), -1);
  assert.equal(queueScrollDirection(160, 320, 64), 0);
  assert.equal(queueScrollDirection(310, 320, 64), 1);
  assert.equal(queueScrollDirection(10, 0, 64), 0);
});

test('队列插入线按触摸行内的位置、移动距离和滚动量计算', async () => {
  const { queueDragPlacement } = await import('../src/queue.ts');
  assert.deepEqual(queueDragPlacement(2, 10, 0, 0, 64, 8), { slot: 2, to: 2 });
  assert.deepEqual(queueDragPlacement(2, 10, 0, 0, 64, 56), { slot: 3, to: 2 });
  assert.deepEqual(queueDragPlacement(2, 10, 40, 0, 64, 8), { slot: 3, to: 2 });
  assert.deepEqual(queueDragPlacement(2, 10, 40, 0, 64, 56), { slot: 4, to: 3 });
  assert.deepEqual(queueDragPlacement(2, 10, -500, 0, 64, 32), { slot: 0, to: 0 });
  assert.deepEqual(queueDragPlacement(2, 10, 400, 400, 64, 32), { slot: 10, to: 9 });
});

test('队列排序保持当前歌曲，随机模式保留所见遍历顺序', async () => {
  const { moveQueuePosition } = await import('../src/queue.ts');
  const items = ['A', 'B', 'C', 'D'];
  const sequential = moveQueuePosition(items, [0, 1, 2, 3], 1, 0, 3, false);
  assert.deepEqual(sequential, {
    queue: ['B', 'C', 'D', 'A'],
    order: [0, 1, 2, 3],
    current: 0,
  });
  const random = moveQueuePosition(items, [2, 0, 3, 1], 0, 3, 1, true);
  assert.deepEqual(random, { queue: items, order: [2, 1, 0, 3], current: 0 });
  assert.equal(moveQueuePosition(items, [0, 0, 2, 3], 0, 0, 1, true), null);
  assert.equal(moveQueuePosition(items, [0, 1, 2, 3], 0, 0, 4, false), null);
  assert.deepEqual(items, ['A', 'B', 'C', 'D']);
});

test('自动播放在列表末尾按循环模式停止或回到第一首', () => {
  assert.equal(nextOnEnd(0, 3, 'off'), 1);
  assert.equal(nextOnEnd(2, 3, 'off'), null);
  assert.equal(nextOnEnd(2, 3, 'queue'), 0);
  assert.equal(nextOnEnd(0, 1, 'queue'), 0);
  assert.equal(nextOnEnd(0, 0, 'queue'), null);
});

test('手动切歌在循环模式下跨越边界', () => {
  assert.equal(adjacentIndex(0, 3, -1, 'off'), null);
  assert.equal(adjacentIndex(0, 3, -1, 'track'), 2);
  assert.equal(adjacentIndex(2, 3, 1, 'queue'), 0);
  assert.equal(adjacentIndex(1, 3, -1, 'off'), 0);
});

test('随机播放固定当前曲目并遍历每首歌曲一次', async () => {
  const { shuffleOrder, adjacentInOrder } = await import('../src/queue.ts');
  const order = shuffleOrder(4, 2, () => 0);
  assert.deepEqual(order, [2, 1, 3, 0]);
  assert.equal(adjacentInOrder(order, 2, 1, 'off'), 1);
  assert.equal(adjacentInOrder(order, 1, -1, 'off'), 2);
  assert.equal(adjacentInOrder(order, 0, 1, 'off'), null);
  assert.equal(adjacentInOrder(order, 0, 1, 'queue'), 2);
  assert.deepEqual(shuffleOrder(0, 0), []);
});

test('下一首插入后保留随机遍历的剩余顺序及当前曲目', async () => {
  const { insertNext, adjacentInOrder } = await import('../src/queue.ts');
  const original = ['A', 'B', 'C', 'D'];
  const inserted = insertNext(original, [2, 0, 3, 1], 0, 'X');
  assert.deepEqual(inserted.queue, ['A', 'X', 'B', 'C', 'D']);
  assert.deepEqual(
    inserted.order.map(index => inserted.queue[index]),
    ['C', 'A', 'X', 'D', 'B'],
  );
  assert.equal(adjacentInOrder(inserted.order, 0, 1, 'off'), 1);
  assert.deepEqual(original, ['A', 'B', 'C', 'D']);
  assert.equal(insertNext(original, [0, 0, 2, 3], 0, 'X'), null);
});

void test('复制曲目到其他歌单时去除来源共享歌单键，保留分集信息', async () => {
  const { copyTrackForPlaylist } = await import('../src/queue.ts');
  const track = { bvid: 'BV1', cid: 1, queueCid: 2, offline: true, title: '分集', sharedUniqueKey: '源键', sharedSortKey: '源排序' };
  const copy = copyTrackForPlaylist(track);
  assert.equal(copy.cid, 2);
  assert.equal(copy.sharedUniqueKey, undefined);
  assert.equal(copy.sharedSortKey, undefined);
  assert.equal(copy.queueCid, undefined);
  assert.equal(copy.offline, undefined);
  assert.equal(track.sharedUniqueKey, '源键');
});

void test('保存队列按实际分 P 去重并保留首次出现顺序', async () => {
  const { newPlaylistTracks } = await import('../src/queue.ts');
  const result = newPlaylistTracks([{ bvid: 'BV1', cid: 1 }], [
    { bvid: 'BV1', queueCid: 1, title: '已有' },
    { bvid: 'BV1', queueCid: 2, title: '第二集' },
    { bvid: 'BV1', cid: 2, title: '重复第二集' },
    { bvid: 'BV1', queueCid: 3, title: '第三集' },
  ]);
  assert.deepEqual(result.map(track => [track.cid, track.title]), [[2, '第二集'], [3, '第三集']]);
  assert.deepEqual(newPlaylistTracks([{ bvid: 'BV1', queueCid: 2 }], [{ bvid: 'BV1', cid: 2 }]), []);
});

void test('读取旧歌单分集时保留共享信息并移除离线队列状态', async () => {
  const { normalizePlaylistTrack } = await import('../src/queue.ts');
  const normalized = normalizePlaylistTrack({ bvid: 'BV1', queueCid: 2, offline: true, sharedUniqueKey: 'remote', sharedSortKey: 'a1' });
  assert.equal(normalized.cid, 2);
  assert.equal(normalized.queueCid, undefined);
  assert.equal(normalized.offline, undefined);
  assert.equal(normalized.sharedUniqueKey, 'remote');
  assert.equal(normalized.sharedSortKey, 'a1');
  assert.equal(normalizePlaylistTrack(null), null);
});

void test('普通视频和同一视频的分 P 有不同播放身份', async () => {
  const { isSameQueueTrack } = await import('../src/queue.ts');
  assert.equal(isSameQueueTrack({ bvid: 'BV1' }, { bvid: 'BV1', cid: 2 }), false);
  assert.equal(isSameQueueTrack({ bvid: 'BV1', cid: 2 }, { bvid: 'BV1', queueCid: 2 }), true);
  assert.equal(isSameQueueTrack({ bvid: 'BV1', cid: 1 }, { bvid: 'BV1', queueCid: 2 }), false);
  assert.equal(isSameQueueTrack({ bvid: 'BV1' }, { bvid: 'BV1' }), true);
});

test('分 P 队列保留顺序、分集编号和封面', async () => {
  const { partQueue } = await import('../src/queue.ts');
  const video = {
    bvid: 'BV123',
    title: '专辑',
    author: 'UP',
    pic: 'https://example.com/a.jpg',
  };
  const queue = partQueue(video, [
    { page: 1, cid: 10, part: '第一首', duration: 20 },
    { page: 2, cid: 11, part: '第二首', duration: 30 },
  ]);
  assert.deepEqual(
    queue.map(item => [item.title, item.cid, item.queueCid, item.duration]),
    [
      ['第一首', 10, 10, 20],
      ['第二首', 11, 11, 30],
    ],
  );
  assert.equal(queue[1].pic, video.pic);
  assert.deepEqual(queue.map(item => item.mainTrackTitle), ['专辑', '专辑']);
});

test('移除队列歌曲时保持当前曲目与随机顺序', async () => {
  const { removeQueueEntry } = await import('../src/queue.ts');
  const queue = ['A', 'B', 'C', 'D'];
  const result = removeQueueEntry(queue, [2, 0, 3, 1], 2, 0);
  assert.deepEqual(result.queue, ['B', 'C', 'D']);
  assert.equal(result.current, 1);
  assert.deepEqual(
    result.order.map(index => result.queue[index]),
    ['C', 'D', 'B'],
  );
  const current = removeQueueEntry(queue, [2, 0, 3, 1], 2, 2);
  assert.equal(current.nextOriginal, 0);
  assert.equal(current.queue[current.current], 'A');
  assert.deepEqual(
    current.order.map(index => current.queue[index]),
    ['A', 'D', 'B'],
  );
  const last = removeQueueEntry(['A'], [0], 0, 0);
  assert.equal(last.current, -1);
  assert.deepEqual(last.queue, []);
});

test('稍后再看队列保留原视频分 P 与封面', async () => {
  const { toViewQueue } = await import('../src/queue.ts');
  const queue = toViewQueue([
    {
      aid: 1,
      bvid: 'BV1',
      cid: 42,
      title: '歌曲',
      owner: { name: 'UP', mid: 7 },
      pic: 'https://example.com/a.jpg',
      duration: 80,
      progress: 10,
    },
    {
      aid: 2,
      bvid: '',
      title: '失效',
      owner: { name: 'UP' },
      duration: 0,
      progress: 0,
    },
  ]);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].queueCid, 42);
  assert.equal(queue[0].pic, 'https://example.com/a.jpg');
  assert.equal(queue[0].duration, 80);
});


test('反序剩余队列只调整当前曲目之后，并禁止随机模式', async () => {
  const { reverseRemainingQueue } = await import('../src/queue.ts');
  const queue = ['A', 'B', 'C', 'D'];
  assert.deepEqual(reverseRemainingQueue(queue, 1, false), ['A', 'B', 'D', 'C']);
  assert.deepEqual(queue, ['A', 'B', 'C', 'D']);
  assert.equal(reverseRemainingQueue(queue, 1, true), null);
  assert.equal(reverseRemainingQueue(queue, 3, false), null);
  assert.equal(reverseRemainingQueue(queue, -1, false), null);
});


test('队列初始定位将当前项居中并限制在内容范围', async () => {
  const { queueInitialOffset } = await import('../src/queue.ts');
  assert.equal(queueInitialOffset(4, 64, 320, 640), 128);
  assert.equal(queueInitialOffset(0, 64, 320, 640), 0);
  assert.equal(queueInitialOffset(9, 64, 320, 640), 320);
  assert.equal(queueInitialOffset(0, 64, 320, 64), 0);
});
