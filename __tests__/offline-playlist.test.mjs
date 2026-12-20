import { test } from 'node:test';
import assert from 'node:assert/strict';
import { offlinePlaylistQueue } from '../src/downloads/queue.ts';
import { isActuallyOffline } from '../src/network.ts';

const task = (bvid, cid, page, state = 'completed') => ({ video: { bvid }, part: { cid, page }, state });

void test('离线歌单保持顺序并按分 P 筛选已完成的下载', () => {
  const tracks = [{ bvid: 'A' }, { bvid: 'B', cid: 2 }, { bvid: 'B', cid: 3 }, { bvid: 'C' }];
  const result = offlinePlaylistQueue(tracks, [task('A', 11, 2), task('A', 10, 1), task('B', 2, 2), task('B', 3, 3, 'failed')]);
  assert.deepEqual(result, [{ bvid: 'A', queueCid: 10, offline: true }, { bvid: 'B', cid: 2, queueCid: 2, offline: true }]);
  assert.equal(tracks[0].offline, undefined);
});

void test('离线判断与原版一致，兼容无线网络误报和 VPN 无法联网', () => {
  assert.equal(isActuallyOffline({ type: 'wifi', isConnected: true, isInternetReachable: false }), false);
  assert.equal(isActuallyOffline({ type: 'cellular', isConnected: true, isInternetReachable: false }), false);
  assert.equal(isActuallyOffline({ type: 'vpn', isConnected: true, isInternetReachable: false }), true);
  assert.equal(isActuallyOffline({ type: 'unknown', isConnected: null, isInternetReachable: null }), false);
  assert.equal(isActuallyOffline({ type: 'wifi', isConnected: false, isInternetReachable: true }), true);
});
