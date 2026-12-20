import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { squircleCorner, squirclePath } from '../src/features/player/utils/squirclePath.ts';

void test('播客曲线参数逐项匹配原版 Swift 实际计算的 40 组参考值', () => {
 const cases=JSON.parse(readFileSync(new URL('./fixtures/squircle-reference.json',import.meta.url),'utf8'));
 assert.equal(cases.length,40);

 for(const item of cases) {
  const actual=squircleCorner(item.size,item.radius,item.smoothing);

  for(const key of ['a','b','c','d','p','r','arc']) assert.ok(Math.abs(actual[key]-item[key])<1e-10,`${item.size}/${item.radius}/${item.smoothing}/${key}`);
 }
});

void test('四个角闭合且使用原版圆弧，不以普通圆角代替平滑曲线', () => {
 const path=squirclePath(322,322*.22,.6);
 assert.equal((path.match(/\ba /g)??[]).length,4);
 assert.equal((path.match(/\bc /g)??[]).length,8);
 assert.ok(path.endsWith('Z'));
 assert.ok(!/NaN|Infinity/.test(path));
 assert.equal(squirclePath(0,0,.6),'');
 assert.equal(squirclePath(100,0,.6),'M 0 0 H 100 V 100 H 0 Z');
});
