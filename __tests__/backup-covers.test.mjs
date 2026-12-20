import test from 'node:test';
import assert from 'node:assert/strict';
import { embedTrackCovers } from '../src/backup/covers.ts';

void test('本地封面写入备份，并在多个分 P 共用时只读取一次', async () => {
  const cover = 'file:///sandbox/track-covers/a-1.png';
  const metadata = JSON.stringify({ title: '歌曲', cover, source: { title: '原曲', cover } });
  const backup = { format: 'bbplayer-htyf', version: 1, exportedAt: '2026-01-01', values: { 'track.metadata.BV123.1': metadata, 'track.metadata.BV123.video': metadata } };
  const reads = [];
  const result = await embedTrackCovers(backup, '/sandbox/track-covers', async path => { reads.push(path); return 'aGVsbG8='; });
  assert.equal(reads.length, 1);
  assert.equal(JSON.parse(result.values['track.metadata.BV123.1']).cover, 'data:image/png;base64,aGVsbG8=');
  assert.equal(backup.values['track.metadata.BV123.1'], metadata);
});

void test('备份拒绝目录外路径和失效封面', async () => {
  const backup = { format: 'bbplayer-htyf', version: 1, exportedAt: '2026-01-01', values: { 'track.metadata.BV123.1': JSON.stringify({ title: '歌曲', cover: 'file:///sandbox/track-covers/../secret.jpg' }) } };
  await assert.rejects(embedTrackCovers(backup, '/sandbox/track-covers', async () => 'x'), /文件名无效/);
  backup.values['track.metadata.BV123.1'] = JSON.stringify({ title: '歌曲', cover: 'file:///other/a.jpg' });
  await assert.rejects(embedTrackCovers(backup, '/sandbox/track-covers', async () => 'x'), /封面目录/);
});

void test('歌单封面与歌曲封面共同打包并去重，保留描述', async () => {
  const cover = 'file:///sandbox/track-covers/shared.png';
  const backup = { format: 'bbplayer-htyf', version: 1, exportedAt: '2026-01-01', values: { 'library.playlists': JSON.stringify([{ id: '1', title: '歌单', description: '描述', coverUrl: cover, tracks: [] }]), 'track.metadata.BV123.video': JSON.stringify({ title: '歌曲', cover }) } };
  let reads = 0;
  const result = await embedTrackCovers(backup, '/sandbox/track-covers', async () => { reads++; return 'aGVsbG8='; });
  const playlist = JSON.parse(result.values['library.playlists'])[0];
  assert.equal(playlist.coverUrl, 'data:image/png;base64,aGVsbG8=');
  assert.equal(playlist.description, '描述');
  assert.equal(reads, 1);
});
