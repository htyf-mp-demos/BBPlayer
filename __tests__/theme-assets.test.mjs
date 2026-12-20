import test from 'node:test';
import assert from 'node:assert/strict';
import { bootCardSources, skinAssetPath, sliderThumbForDirection } from '../src/theme/assets.ts';

void test('主题素材只解析安装记录中的安全文件，兼容协议相对地址', () => {
  const mapping = { 'https://example.invalid/icon.png': 'asset-0001', 'https://example.invalid/bad.png': '../outside' };
  assert.equal(skinAssetPath('//example.invalid/icon.png', mapping), 'asset-0001');
  assert.equal(skinAssetPath('https://example.invalid/bad.png', mapping), undefined);
  assert.equal(skinAssetPath('https://example.invalid/missing.png', mapping), undefined);
  assert.equal(skinAssetPath(null, mapping), undefined);
});

void test('启动海报保留收藏集卡牌及装扮竖版背景，忽略横版和空图', () => {
  const detail = { item_id: 1, name: '收藏', collection: { actId: 1, lotteryId: 2, cards: [{ name: '卡牌', image: 'https://example.invalid/card', videos: [] }] }, suit_items: { space_bg: [{ item_id: 3, name: '空间', properties: { image1_landscape: 'horizontal', image1_portrait: 'portrait', image2_portrait: ' ' } }] } };
  assert.deepEqual(bootCardSources(detail), [{ name: '卡牌', image: 'https://example.invalid/card' }, { name: '空间', image: 'portrait' }]);
});

void test('拖动滑块时按方向选择素材，缺失时回退普通图标', () => {
  const thumb = { normal: 'normal', left: 'left', right: 'right' };
  assert.equal(sliderThumbForDirection(thumb, null), 'normal');
  assert.equal(sliderThumbForDirection(thumb, 'left'), 'left');
  assert.equal(sliderThumbForDirection(thumb, 'right'), 'right');
  assert.equal(sliderThumbForDirection({ normal: 'normal' }, 'left'), 'normal');
  assert.equal(sliderThumbForDirection({ left: 'left' }, 'left'), undefined);
});
