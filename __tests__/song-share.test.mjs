import assert from 'node:assert/strict';
import { test } from 'node:test';
import { songShareUrl } from '../src/features/player/utils/songShare.ts';

void test('歌曲分享链接保留原版曲目标识、标题、封面与分 P', () => {
  const video = { bvid: 'BV123', title: '歌 & 曲', author: '作者', pic: 'https://example.com/a?x=1&y=2' };
  const url = new URL(songShareUrl(video, { cid: 456, page: 2, part: '第二集' }));
  assert.equal(url.origin + url.pathname, 'https://bbplayer.roitium.com/share/track');
  assert.equal(url.searchParams.get('id'), 'bilibili::BV123::456');
  assert.equal(url.searchParams.get('title'), video.title);
  assert.equal(url.searchParams.get('cover'), video.pic);
  assert.equal(url.searchParams.get('p'), '2');
  assert.equal(new URL(songShareUrl(video)).searchParams.has('p'), false);
});
