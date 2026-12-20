import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseExternalSession,
  restoreExternalMatches,
  serializeExternalSession,
} from '../src/external-session.ts';

test('匹配会话区分未处理、失败与成功，歌单内容变化时避免错配', () => {
  const playlist = {
    title: '歌单',
    author: '用户',
    trackCount: 3,
    tracks: [
      { title: '一', artists: ['甲'], album: '碟', duration: 100 },
      { title: '二', artists: ['乙'], album: '碟', duration: 120 },
      { title: '三', artists: ['丙'], album: '碟', duration: 130 },
    ],
  };
  const video = { bvid: 'BV123', title: '视频', author: 'UP' };
  const stored = parseExternalSession(
    serializeExternalSession(playlist, [video, null, undefined]),
  );
  assert.deepEqual(restoreExternalMatches(playlist, stored), [
    video,
    null,
    undefined,
  ]);
  const changed = {
    ...playlist,
    tracks: [playlist.tracks[1], playlist.tracks[0], playlist.tracks[2]],
  };
  assert.deepEqual(restoreExternalMatches(changed, stored), [
    undefined,
    undefined,
    undefined,
  ]);
  assert.equal(parseExternalSession('{bad'), null);
  assert.equal(
    parseExternalSession(
      JSON.stringify({ ...stored, results: { 0: { bvid: 'invalid' } } }),
    ),
    null,
  );
});
