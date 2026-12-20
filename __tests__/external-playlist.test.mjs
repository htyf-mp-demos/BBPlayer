import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseExternalPlaylistInfo,
  fetchExternalPlaylist,
  bestExternalMatch,
} from '../src/external-playlist.ts';

test('识别网易云和 QQ 歌单链接，匹配时按原版排除分区和时长不符视频', () => {
  assert.deepEqual(
    parseExternalPlaylistInfo('https://music.163.com/#/playlist?id=123'),
    { id: '123', source: 'netease' },
  );
  assert.deepEqual(
    parseExternalPlaylistInfo('https://y.qq.com/n/ryqq/playlist?id=456'),
    { id: '456', source: 'qq' },
  );
  const track = { title: '歌', artists: ['歌手'], album: '', duration: 180 };
  const videos = [
    { bvid: 'BV1', title: '翻唱', author: 'A', typeid: '31', duration: '3:00' },
    { bvid: 'BV2', title: '太长', author: 'B', duration: '4:00' },
    { bvid: 'BV3', title: '匹配', author: 'C', duration: '3:05' },
  ];
  assert.equal(bestExternalMatch(videos, track).bvid, 'BV3');
});

test('外部来源解析歌曲、时长和封面', async context => {
  const crypto = {
    aesEcb: () => 'ENCRYPTED',
    decryptEcb: () =>
      JSON.stringify({
        code: 200,
        playlist: {
          name: '网易歌单',
          trackCount: 1,
          creator: { nickname: '作者' },
          tracks: [
            {
              name: '歌曲',
              ar: [{ name: '歌手' }],
              al: { name: '专辑', picUrl: 'http://example.com/a' },
              dt: 120000,
            },
          ],
        },
      }),
  };
  context.mock.method(globalThis, 'fetch', async input => {
    if (String(input).includes('163.com')) return new Response('encrypted');
    return Response.json({
      code: 0,
      data: {
        cdlist: [
          {
            dissname: 'QQ 歌单',
            songnum: 1,
            songlist: [
              {
                name: '歌',
                singer: [{ name: '人' }],
                album: { name: '碟', mid: 'abc' },
                interval: 60,
              },
            ],
          },
        ],
      },
    });
  });
  const signal = new AbortController().signal;
  const netease = await fetchExternalPlaylist('netease', '123', crypto, signal);
  assert.equal(netease.tracks[0].duration, 120);
  assert.equal(netease.tracks[0].coverUrl, 'https://example.com/a');
  const qq = await fetchExternalPlaylist('qq', '456', crypto, signal);
  assert.equal(qq.tracks[0].duration, 60);
  assert.equal(qq.tracks[0].artists[0], '人');
  await assert.rejects(
    fetchExternalPlaylist('qq', 'invalid', crypto, signal),
    /数字/,
  );
});
