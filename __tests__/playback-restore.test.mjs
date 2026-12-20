import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canPersistPlaybackSnapshot, parsePlaybackSnapshot } from '../src/playback-restore.ts';

test('队列切换期间仅在目标分集就绪后保存快照，手动切换仍可保存', () => {
  const state = { videoBvid: 'BV123', selectedBvid: 'BV123', selectedCid: 11, queueBvid: 'BV123', requestingPart: false, pendingSelection: { bvid: 'BV123', cid: 22 } };
  assert.equal(canPersistPlaybackSnapshot(state), false);
  assert.equal(canPersistPlaybackSnapshot({ ...state, selectedCid: 22, requestingPart: true }), false);
  assert.equal(canPersistPlaybackSnapshot({ ...state, selectedCid: 22 }), true);
  assert.equal(canPersistPlaybackSnapshot({ ...state, pendingSelection: null }), true);
  assert.equal(canPersistPlaybackSnapshot({ ...state, selectedCid: 22, queueBvid: 'BV456' }), false);
});

test('恢复快照保留播放队列、分 P 和进度，并拒绝损坏的数据', () => {
  const snapshot = {
    queue: [
      {
        bvid: 'BV123',
        title: '歌曲',
        author: '作者',
        queueCid: 42,
        offline: true,
      },
    ],
    index: 0,
    cid: 42,
    position: 23.5,
    offline: true,
  };
  assert.deepEqual(parsePlaybackSnapshot(JSON.stringify(snapshot)), snapshot);
  assert.equal(parsePlaybackSnapshot('{bad'), null);
  assert.equal(
    parsePlaybackSnapshot(JSON.stringify({ ...snapshot, index: 1 })),
    null,
  );
  assert.equal(
    parsePlaybackSnapshot(JSON.stringify({ ...snapshot, cid: 0 })),
    null,
  );
  assert.equal(
    parsePlaybackSnapshot(JSON.stringify({ ...snapshot, position: -1 })),
    null,
  );
  assert.equal(parsePlaybackSnapshot(JSON.stringify({ ...snapshot, queue: [{ ...snapshot.queue[0], cid: -1 }] })), null);
  assert.equal(parsePlaybackSnapshot(JSON.stringify({ ...snapshot, queue: [{ ...snapshot.queue[0], offline: 'true' }] })), null);
});
