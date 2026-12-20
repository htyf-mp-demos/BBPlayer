import test from 'node:test';
import assert from 'node:assert/strict';
import { getGarbSuitDetail, searchGarbSkins } from '../src/bilibili.ts';
import { mapGarbSearchItem } from '../src/theme/search.ts';

void test('主题搜索沿用原版字段映射及分页参数', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    assert.equal(url.pathname, '/x/garb/v2/mall/home/search');
    assert.equal(url.searchParams.get('key_word'), '测试主题');
    assert.equal(url.searchParams.get('pn'), '2');
    assert.equal(url.searchParams.get('ps'), '5');

    return Response.json({ code: 0, data: { pn: 2, ps: 5, total: 11, list: [
      { part_id: 0, item_id: 7, name: '收藏集', properties: { dlc_act_id: '12', dlc_lottery_id: '34', image_cover_long: 'https://example.invalid/cover' } },
      { part_id: 6, item_id: 8, name: '装扮', properties: {} },
    ] } });
  });
  const result = await searchGarbSkins('测试主题', 2, new AbortController().signal);

  assert.equal(result.hasMore, true);
  assert.deepEqual(result.items[0], { kind: 'collection', actId: 12, lotteryId: 34, itemId: 7, name: '收藏集', partId: 0, coverUri: 'https://example.invalid/cover' });
  assert.equal(result.items[1].kind, 'suit');
  assert.equal(mapGarbSearchItem({ part_id: 9, properties: null }).kind, null);
});

void test('读取主题装扮详情并保留原版资源结构', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    assert.equal(url.pathname, '/x/garb/v2/mall/suit/detail');
    assert.equal(url.searchParams.get('item_id'), '42');
    return Response.json({ code: 0, data: { item_id: 42, name: '主题', suit_items: { skin: [{ item_id: 9, name: '皮肤', properties: { color: '#123456' } }] } } });
  });
  const detail = await getGarbSuitDetail(42, new AbortController().signal);
  assert.equal(detail.suit_items.skin[0].properties.color, '#123456');
});
