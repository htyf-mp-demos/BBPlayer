import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDurationToHHMMSS, sliderFraction, sliderGeometry } from '../src/features/player/utils/sliderGeometry.ts';

test('音乐轨道 90% 与播客全宽手势映射一致，边缘点按钳制到首尾', () => {
  assert.equal(sliderFraction(20, 400, false), 0);
  assert.equal(sliderFraction(200, 400, false), 0.5);
  assert.equal(sliderFraction(380, 400, false), 1);
  assert.equal(sliderFraction(20, 400, true), 0.05);
  assert.equal(sliderFraction(-10, 400, false), 0);
  assert.equal(sliderFraction(410, 400, true), 1);
  assert.equal(sliderFraction(20, 0, false), 0);
});

test('暂停轨道保留 16 点圆形滑块、两侧 6 点间隔与终点圆点', () => {
  const middle = sliderGeometry(300, 28, 0.5, 16, 3);
  assert.equal(middle.active, 'M1.5 14 L134.5 14');
  assert.equal(middle.inactive, 'M165.5 14 L298.5 14');
  assert.equal(middle.thumbX, 142);
  assert.equal(middle.stopX, 298);
  assert.equal(middle.stopRadius, 2);
  const start = sliderGeometry(300, 28, 0, 16, 3);
  assert.equal(start.active, '');
  const end = sliderGeometry(300, 28, 1, 16, 3);
  assert.equal(end.inactive, '');
  assert.equal(end.stopRadius, 0);
});

test('源波形周期 30 点、振幅 3 点，拖动粗轨保留间隔和皮肤尺寸', () => {
  const wave = sliderGeometry(300, 28, 0.5, 16, 3, 6, 1, 0);
  const points = [...wave.active.matchAll(/[ML]([\d.]+) ([-\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
  assert.deepEqual(points[0], [1.5, 14]);
  assert.ok(points.every(([, y]) => y >= 11 && y <= 17));
  assert.ok(Math.abs(points[30][1] - points[0][1]) < 0.000001);
  const dragged = sliderGeometry(300, 28, 0.5, 20, 12);
  assert.equal(dragged.active, 'M6 14 L128 14');
  assert.equal(dragged.inactive, 'M172 14 L294 14');
  assert.equal(dragged.thumbX, 140);
});

test('播放器时间沿用原版的两位分钟与小时', () => {
  assert.equal(formatDurationToHHMMSS(0), '00:00');
  assert.equal(formatDurationToHHMMSS(199), '03:19');
  assert.equal(formatDurationToHHMMSS(3661), '01:01:01');
});
