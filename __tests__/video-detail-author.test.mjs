import test from 'node:test';
import assert from 'node:assert/strict';
import { getVideo } from '../src/bilibili.ts';

void test('视频详情保留作者 ID，用于从播放器打开作者空间', async context => {
  context.mock.method(globalThis, 'fetch', async () => Response.json({
    code: 0,
    data: { bvid: 'BVsynthetic', title: '合成视频', owner: { mid: 42, name: '合成作者' } },
  }));
  const video = await getVideo('BVsynthetic', new AbortController().signal);
  assert.equal(video.mid, 42);
  assert.equal(video.author, '合成作者');
});
