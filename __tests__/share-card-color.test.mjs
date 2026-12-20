import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SHARE_COLOR, shareCardColor } from '../src/features/player/utils/shareCardColor.ts';

void test('分享卡片按宿主调色板选择颜色并限制亮度，异常颜色回退', () => {
  const android = { platform: 'android', lightMuted: '#ffffff', darkMuted: '#102030', muted: '#334455' };
  assert.equal(shareCardColor(android, false), '#595959');
  assert.equal(shareCardColor(android, true), '#102030');
  assert.equal(shareCardColor({ platform: 'ios', background: '#000000' }, false), '#000000');
  assert.equal(shareCardColor({ platform: 'ios', background: 'invalid' }, false), DEFAULT_SHARE_COLOR);
});
