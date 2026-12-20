import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bestLyricCandidate,
  cleanLyricKeyword,
  getQQLyrics,
  searchQQLyrics,
} from '../src/lyrics/qqmusic.ts';

test('QQ 音乐搜索和歌词请求保留原版参数及解码翻译', async context => {
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (url.hostname === 'u.y.qq.com') {
      const request = JSON.parse(options.body);
      assert.equal(request.req.param.query, '歌曲');
      return Response.json({
        code: 0,
        req: {
          code: 0,
          data: {
            body: {
              song: {
                list: [
                  {
                    mid: 'a',
                    name: '歌曲',
                    interval: 200,
                    singer: [{ name: '歌手' }],
                  },
                  { mid: 'b', name: '歌曲现场', interval: 183, singer: [] },
                ],
              },
            },
          },
        },
      });
    }
    assert.equal(url.searchParams.get('songmid'), 'b');
    assert.equal(url.searchParams.get('nobase64'), '1');
    return Response.json({
      code: 0,
      lyric: '[00:01.00]你&#22909;&amp;我',
      trans: '[00:01.00]hello &lt;world&gt;',
    });
  });
  const { signal } = new AbortController();
  const songs = await searchQQLyrics('歌曲', signal);
  assert.equal(bestLyricCandidate(songs, 181).remoteId, 'b');
  assert.equal(bestLyricCandidate(songs, 0).remoteId, 'a');
  assert.deepEqual(await getQQLyrics('b', signal), {
    lrc: '[00:01.00]你好&我',
    tlyric: '[00:01.00]hello <world>',
    romalrc: '',
  });
  assert.equal(cleanLyricKeyword('【翻唱】《歌曲》视频'), '歌曲');
});

test('歌词接口失败或没有歌词时返回可见错误', async context => {
  context.mock.method(globalThis, 'fetch', async () =>
    Response.json({ code: 0, lyric: '' }),
  );
  const { signal } = new AbortController();
  await assert.rejects(getQQLyrics('a', signal), /暂无歌词/);
});
