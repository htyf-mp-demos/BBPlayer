import assert from 'node:assert/strict';
import { test } from 'node:test';
import { titleWidth } from '../src/capsule.ts';

const capsule = { left: 296, right: 380, top: 24, bottom: 56 };

test('胶囊使用逻辑点，只约束两轴均相交的标题', () => {
  assert.equal(
    titleWidth({ left: 16, right: 380, top: 29, bottom: 55 }, capsule),
    272,
  );
  assert.equal(
    titleWidth({ left: 16, right: 100, top: 29, bottom: 55 }, capsule),
    undefined,
  );
  assert.equal(
    titleWidth({ left: 16, right: 380, top: 60, bottom: 95 }, capsule),
    undefined,
  );
});

test('未测量和无效矩形回退到普通布局，窗口变化后重新求交', () => {
  const title = { left: 16, right: 380, top: 29, bottom: 55 };
  assert.equal(titleWidth(title), undefined);
  assert.equal(titleWidth(title, { ...capsule, top: NaN }), undefined);
  assert.equal(
    titleWidth(title, { ...capsule, left: 620, right: 710 }),
    undefined,
  );
});
