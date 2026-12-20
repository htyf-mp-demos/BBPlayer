import type { BilibiliGarbAssetBagResponse } from '../../../../../github/BBPlayer/apps/mobile/src/types/apis/bilibili';
import type { BilibiliGarbBenefitResponse, BilibiliGarbSuitDetailResponse } from '../../../../../github/BBPlayer/apps/mobile/src/types/apis/garb';

export interface CollectionThemeDetail extends BilibiliGarbSuitDetailResponse {
  collection: { actId: number; lotteryId: number; cards: { name: string; image: string; videos: string[] }[] };
}

/** 将原版收藏集奖励解析成可与装扮共享的资源结构，同时保留启动卡牌。 */
export async function buildCollectionDetail(
  actId: number,
  lotteryId: number,
  name: string,
  bag: BilibiliGarbAssetBagResponse,
  benefit: (id: string) => Promise<BilibiliGarbBenefitResponse | null>,
): Promise<CollectionThemeDetail> {
  if (!Number.isSafeInteger(actId) || actId <= 0 || !Number.isSafeInteger(lotteryId) || lotteryId <= 0) throw new Error('收藏集编号无效');
  const cards: CollectionThemeDetail['collection']['cards'] = [];

  const addCard = (card: { card_name?: string; card_img?: string; video_list?: string[] | null } | undefined) => {
    if (card) cards.push({ name: card.card_name || `卡牌 ${cards.length + 1}`, image: card.card_img ?? '', videos: card.video_list ?? [] });
  };

  for (const entry of bag.item_list ?? []) addCard(entry.card_item);

  const components = (bag.collect_list ?? []).flatMap(entry => {
    if (entry.redeem_item_type === 1) {
      addCard(entry.card_item?.card_asset_info?.card_item);

      return [];
    }

    if (![2, 3, 5].includes(entry.redeem_item_type) || !entry.redeem_item_id) return [];
    const ids = entry.redeem_item_id.split('&').map(id => id.trim()).filter(Boolean);

    return ids.map(id => ({ id, name: ids.length > 1 ? '' : entry.redeem_item_name }));
  });

  const resolved = await Promise.all(components.map(async component => ({ ...component, data: await benefit(component.id) })));
  const suit_items: BilibiliGarbSuitDetailResponse['suit_items'] = {};

  for (const { id, name: componentName, data } of resolved) {
    if (!data) continue;
    const item_id = Number(id) || 0;
    const common = { item_id, name: componentName || data.name || '' };

    switch (data.part_id) {
      case 1: (suit_items.card ??= []).push({ ...common, properties: data.properties ?? {} }); break;
      case 3: (suit_items.thumbup ??= []).push({ ...common, properties: data.properties ?? {} }); break;
      case 9: (suit_items.skin ??= []).push({ ...common, properties: data.properties ?? {} }); break;
      case 10: (suit_items.loading ??= []).push({ ...common, properties: data.properties ?? {} }); break;
      case 11: (suit_items.play_icon ??= []).push({ ...common, properties: data.properties ?? {} }); break;
    }
  }

  return { item_id: actId, name, suit_items, collection: { actId, lotteryId, cards } };
}
