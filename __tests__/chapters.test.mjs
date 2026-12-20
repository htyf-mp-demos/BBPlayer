import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  normalizeChapters,
  chapterIndexAt,
  chapterBoundaries,
} from '../src/features/player/utils/chapters.ts';
import { getVideoViewPoints } from '../src/bilibili.ts';

test('章节按时间排序、处理重叠和间隙，并定位当前章节', () => {
  const chapters = normalizeChapters(
    [
      { from: 40, to: 99, content: ' 结尾 ' },
      { from: 0, to: 30, content: '开头' },
      { from: 20, to: 25, content: '中间' },
      { from: 20, to: 35, content: '重复' },
      { from: -1, to: 2, content: '无效' },
      { from: 50, to: 60, content: ' ' },
    ],
    100,
  );
  assert.deepEqual(
    chapters.map(x => [x.title, x.startSeconds, x.endSeconds]),
    [
      ['开头', 0, 20],
      ['中间', 20, 25],
      ['结尾', 40, 100],
    ],
  );
  assert.equal(chapterIndexAt(chapters, 20), 1);
  assert.equal(chapterIndexAt(chapters, 30), -1);
  assert.equal(chapterIndexAt(chapters, 99), 2);
  assert.deepEqual(chapterBoundaries(chapters, 100), [0.2, 0.25, 0.4]);
  assert.deepEqual(normalizeChapters([], 0), []);
});

test('章节请求使用当前视频和分 P，缺失章节返回空列表', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    assert.equal(url.pathname, '/x/player/v2');
    assert.equal(url.searchParams.get('bvid'), 'BV1');
    assert.equal(url.searchParams.get('cid'), '42');
    return Response.json({ code: 0, data: {} });
  });
  assert.deepEqual(
    await getVideoViewPoints('BV1', 42, new AbortController().signal),
    [],
  );
});

test('新播放按歌单偏好解析模式，跟随全局使用当前设置', async () => {
  const { resolvePlayerMode } =
    await import('../src/features/player/utils/playerPreference.ts');
  assert.equal(resolvePlayerMode('inherit', 'podcast'), 'podcast');
  assert.equal(resolvePlayerMode(undefined, 'music'), 'music');
  assert.equal(resolvePlayerMode('music', 'podcast'), 'music');
  assert.equal(resolvePlayerMode('podcast', 'music'), 'podcast');
});

void test('打开章节列表时当前章节居中，顶部不产生负偏移', async () => {
  const { chapterInitialOffset } = await import('../src/features/player/utils/chapters.ts');
  assert.equal(chapterInitialOffset(800, 60, 400), 630);
  assert.equal(chapterInitialOffset(40, 60, 400), 0);
});
