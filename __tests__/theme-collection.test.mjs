import test from 'node:test';
import assert from 'node:assert/strict';
import { getGarbCollectionDetail } from '../src/bilibili.ts';
import { buildCollectionDetail } from '../src/theme/collection.ts';
import { suitAssetUrls } from '../src/theme/install.ts';

void test('收藏集资产包和组合奖励按原版接口解析为可共享装扮结构', async context => {
  const requests = [];
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    requests.push(url);

    if (url.pathname === '/x/vas/dlc_act/asset_bag') {
      assert.equal(url.searchParams.get('act_id'), '12');
      assert.equal(url.searchParams.get('lottery_id'), '34');

      return Response.json({ code: 0, data: { item_list: [{ card_item: { card_name: '卡牌', card_img: 'https://example.invalid/card.png', video_list: ['https://example.invalid/card.mp4'] } }], collect_list: [
        { redeem_item_type: 2, redeem_item_id: '101&102', redeem_item_name: '组合' },
        { redeem_item_type: 3, redeem_item_id: '103', redeem_item_name: '滑块' },
        { redeem_item_type: 5, redeem_item_id: '104', redeem_item_name: '已下架' },
      ] } });
    }

    assert.equal(url.pathname, '/x/garb/v2/user/suit/benefit');
    assert.equal(url.searchParams.get('part'), 'emoji_package');
    const id = url.searchParams.get('item_id');
    const parts = { '101': { part_id: 9, name: '皮肤', properties: { color: '#123456' } }, '102': { part_id: 1, name: '头像框', properties: { image: 'https://example.invalid/frame.png' } }, '103': { part_id: 11, name: '滑块', properties: { middle_png: 'https://example.invalid/thumb.png' } }, '104': null };

    return Response.json({ code: 0, data: parts[id] });
  });
  const result = await getGarbCollectionDetail(12, 34, '收藏集', new AbortController().signal);
  assert.equal(requests.length, 5);
  assert.equal(result.collection.cards[0].name, '卡牌');
  assert.equal(result.suit_items.skin[0].properties.color, '#123456');
  assert.equal(result.suit_items.card[0].properties.image, 'https://example.invalid/frame.png');
  assert.equal(result.suit_items.play_icon[0].name, '滑块');
  assert.equal(result.collection.lotteryId, 34);
  assert.deepEqual(suitAssetUrls(result, null), ['https://example.invalid/card.png', 'https://example.invalid/card.mp4', 'https://example.invalid/frame.png', 'https://example.invalid/thumb.png']);
});

void test('收藏集组件获取失败时不返回不完整资源', async () => {
  const bag = { collect_list: [{ redeem_item_type: 2, redeem_item_id: '1', redeem_item_name: '失败' }] };
  await assert.rejects(buildCollectionDetail(1, 2, '收藏集', bag, async () => { throw new Error('组件失败'); }), /组件失败/);
});
