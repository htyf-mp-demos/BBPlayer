import test from 'node:test';
import assert from 'node:assert/strict';
import { getVideoLike, setApiCookie, setVideoLike } from '../src/bilibili.ts';

void test('视频点赞读取状态并携带 CSRF 提交点赞或取消', async context => {
  setApiCookie('SESSDATA=test; bili_jct=token');
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    calls.push({ url, options });
    if (url.pathname.endsWith('/has/like')) return Response.json({ code: 0, data: 1 });
    return Response.json({ code: 0 });
  });
  assert.equal(await getVideoLike('BVsynthetic', new AbortController().signal), true);
  await setVideoLike('BVsynthetic', true);
  await setVideoLike('BVsynthetic', false);
  assert.equal(calls[0].url.searchParams.get('bvid'), 'BVsynthetic');
  assert.equal(calls[1].url.pathname, '/x/web-interface/archive/like');
  assert.equal(new URLSearchParams(calls[1].options.body).get('csrf'), 'token');
  assert.equal(new URLSearchParams(calls[1].options.body).get('like'), '1');
  assert.equal(new URLSearchParams(calls[2].options.body).get('like'), '2');
  setApiCookie('');
});

void test('重复点赞视为成功，其他服务端错误和未登录向界面报告', async context => {
  setApiCookie('bili_jct=token');
  context.mock.method(globalThis, 'fetch', async () => Response.json({ code: 65006, message: '重复点赞' }));
  await setVideoLike('BVsynthetic', true);
  await assert.rejects(setVideoLike('BVsynthetic', false), /重复点赞/);
  setApiCookie('');
  await assert.rejects(setVideoLike('BVsynthetic', true), /登录/);
});
