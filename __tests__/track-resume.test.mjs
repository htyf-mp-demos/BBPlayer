import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTrackResume, snapshotPosition, validTrackResume } from '../src/track-resume.ts';
import { parsePlaybackSnapshot } from '../src/playback-restore.ts';

test('逐首断点只接受有效的中途位置，损坏数据安全忽略', () => {
  const record = { position: 30, duration: 60, updatedAt: 123 };
  assert.deepEqual(parseTrackResume(JSON.stringify(record)), record);
  assert.equal(validTrackResume({ ...record, position: 0 }), false);
  assert.equal(validTrackResume({ ...record, position: 60 }), false);
  assert.equal(validTrackResume({ ...record, duration: Infinity }), false);
  assert.equal(parseTrackResume('{'), null);
});

test('已经加载的零进度不会回退到旧断点，加载前保留待恢复位置', () => {
  assert.equal(snapshotPosition({ position: 0, duration: 120 }, 65), 0);
  assert.equal(snapshotPosition({ position: 12, duration: 120 }, 65), 12);
  assert.equal(snapshotPosition({ position: 0, duration: 0 }, 65), 65);
  assert.equal(snapshotPosition(null, Number.NaN), 0);
});

test('会话快照恢复播放器模式，同时兼容旧快照', () => {
  const snapshot = {
    queue: [{ bvid: 'BV123', title: '节目', author: '作者' }],
    index: 0,
    cid: 7,
    position: 30,
    offline: false,
  };
  assert.equal(
    parsePlaybackSnapshot(JSON.stringify({ ...snapshot, mode: 'podcast' }))
      .mode,
    'podcast',
  );
  assert.ok(parsePlaybackSnapshot(JSON.stringify(snapshot)));
  assert.equal(
    parsePlaybackSnapshot(JSON.stringify({ ...snapshot, mode: 'invalid' })),
    null,
  );
});
