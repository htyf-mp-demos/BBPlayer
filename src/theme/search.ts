import type { GarbSkinSearchResult } from '../../../../../github/BBPlayer/apps/mobile/src/lib/api/bilibili/garb';

export interface GarbSearchItem {
  item_id?: number;
  name?: string;
  part_id?: number;
  properties?: {
    dlc_act_id?: string;
    dlc_lottery_id?: string;
    image_cover?: string;
    image_cover_long?: string;
    fan_share_image?: string;
  } | null;
}

/** 沿用原版装扮搜索的类型和 ID 映射。 */
export function mapGarbSearchItem(item: GarbSearchItem): GarbSkinSearchResult {
  const props = item.properties ?? {};
  const partId = item.part_id ?? null;

  return {
    actId: Number(props.dlc_act_id) || null,
    coverUri: props.image_cover ?? props.image_cover_long ?? props.fan_share_image ?? null,
    itemId: item.item_id || null,
    kind: partId === 0 ? 'collection' : partId === 6 ? 'suit' : null,
    lotteryId: Number(props.dlc_lottery_id) || null,
    name: item.name || '未命名装扮',
    partId,
  };
}

export function garbSearchKey(item: GarbSkinSearchResult): string {
  return `${item.kind ?? 'unknown'}:${item.actId ?? ''}:${item.lotteryId ?? ''}:${item.itemId ?? ''}:${item.name}`;
}
