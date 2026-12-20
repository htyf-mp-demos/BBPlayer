import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { controlFrames, sampleProperty, contourPath } from '../scripts/player-control-frames.mjs';

const root = new URL('../', import.meta.url);

void test('播放器帧资源与五枚原版动画及源文件校验值一致', async () => {
  const generated = JSON.parse(await readFile(new URL('src/features/player/assets/controls.json', root), 'utf8'));

  for (const name of ['play-pause', 'skip-prev', 'skip-next', 'rewind-15', 'fast-forward-15']) {
    const bytes = await readFile(new URL(`../../../github/BBPlayer/apps/mobile/src/assets/lottie/${name}.json`, root));
    const source = JSON.parse(bytes);
    const expected = { sourceSha256: createHash('sha256').update(bytes).digest('hex'), ...controlFrames(source) };
    assert.deepEqual(generated[name], expected, `${name} 应随原版资源重新生成`);
    assert.equal(expected.frames.length, source.op - source.ip + 1);
    assert.ok(expected.frames.every(frame => frame.every(path => !/NaN|undefined/.test(path.d + path.transform))));
  }

  assert.notDeepEqual(generated['play-pause'].frames[0], generated['play-pause'].frames[8]);
  assert.ok(generated['skip-prev'].frames[45].some(path => path.clip));
  assert.ok(generated['skip-next'].frames[45].some(path => path.clip));
  assert.equal(generated['rewind-15'].last / generated['rewind-15'].fps, 0.5);
});

void test('贝塞尔路径展开保留闭合边与相对控制点', () => {
  const contour = { v: [[1, 2], [5, 6]], o: [[2, 0], [0, 1]], i: [[-1, 0], [0, -2]], c: true };
  assert.equal(contourPath(contour), 'M1 2 C3 2 5 4 5 6 C5 7 0 2 1 2 Z');
  assert.equal(contourPath({ ...contour, c: false }), 'M1 2 C3 2 5 4 5 6');
});

void test('关键帧首尾与时间缓动、静态属性及不支持的效果', () => {
  const property = { a: 1, k: [{ t: 0, s: [0], o: { x: 0, y: 0 }, i: { x: 1, y: 1 } }, { t: 8, s: [100] }] };
  assert.deepEqual(sampleProperty(property, -1), [0]);
  assert.deepEqual(sampleProperty(property, 8), [100]);
  assert.ok(Math.abs(sampleProperty(property, 4)[0] - 50) < 0.0001);
  assert.equal(sampleProperty({ a: 0, k: 20 }, 5), 20);
  assert.throws(() => controlFrames({ assets: [], layers: [{ ty: 2 }] }), /不支持的图层/);
});
