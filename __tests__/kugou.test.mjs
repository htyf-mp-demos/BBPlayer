import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  decodeKugouContent,
  getKugouLyrics,
  searchKugouLyrics,
} from '../src/lyrics/kugou.ts';
import { getBestLyrics, searchAllLyrics } from '../src/lyrics/providers.ts';

test('酷狗搜索、候选歌词和 UTF-8 下载按原版参数衔接', async context => {
  const lrc = '[00:01.00]你好 🎵';
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.hostname === 'mobilecdn.kugou.com') {
      assert.equal(url.searchParams.get('keyword'), '歌曲');
      return Response.json({
        status: 1,
        data: {
          info: [
            {
              hash: 'HASH',
              songname: '歌曲',
              singername: '歌手',
              duration: 120,
            },
          ],
        },
      });
    }
    if (url.hostname === 'krcs.kugou.com') {
      assert.equal(url.searchParams.get('hash'), 'HASH');
      return Response.json({ candidates: [{ id: '123', accesskey: 'key' }] });
    }
    assert.equal(url.hostname, 'lyrics.kugou.com');
    assert.equal(url.searchParams.get('id'), '123');
    assert.equal(url.searchParams.get('accesskey'), 'key');
    return Response.json({ content: Buffer.from(lrc).toString('base64') });
  });
  const { signal } = new AbortController();
  assert.deepEqual(await searchKugouLyrics('歌曲', signal), [
    {
      source: 'kugou',
      remoteId: 'HASH',
      title: '歌曲',
      artist: '歌手',
      duration: 120,
    },
  ]);
  assert.deepEqual(await getKugouLyrics('HASH', signal), {
    lrc,
    tlyric: '',
    romalrc: '',
  });
  assert.throws(() => decodeKugouContent('@@@'), /编码无效/);
});

test('自动匹配允许一个来源失败，手动搜索保留其他来源结果', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.hostname === 'u.y.qq.com') throw new Error('QQ 不可用');
    if (url.hostname === 'mobilecdn.kugou.com')
      return Response.json({
        status: 1,
        data: { info: [{ hash: 'HASH', songname: '歌', duration: 120 }] },
      });
    if (url.hostname === 'krcs.kugou.com')
      return Response.json({ candidates: [{ id: '1', accesskey: 'key' }] });
    return Response.json({
      content: Buffer.from('[00:01]歌词').toString('base64'),
    });
  });
  const { signal } = new AbortController();
  assert.equal(
    (await getBestLyrics('歌', 120, 'auto', signal)).lrc,
    '[00:01]歌词',
  );
  const results = [];
  await searchAllLyrics('歌', signal, songs => results.push(...songs));
  assert.equal(results[0].source, 'kugou');
});
