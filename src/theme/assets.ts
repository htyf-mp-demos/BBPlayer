import type { BilibiliGarbSuitDetailResponse } from '../../../../../github/BBPlayer/apps/mobile/src/types/apis/garb';
import type { CollectionThemeDetail } from './collection';

/** 将清单中的远程地址映射为已下载文件；不接受路径穿越或未登记文件。 */
// oxlint-disable-next-line anti-slop/no-unknown-parameters, anti-slop/no-unsafe-dictionary-type -- 本地清单可能损坏，路径在此处校验。
export function skinAssetPath(source: unknown, mapping: Record<string, unknown>): string | undefined {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 主题清单来自本地文件，字段可能损坏。
  if (typeof source !== 'string') return undefined;
  const normalized = source.startsWith('//') ? `https:${source}` : source;
  const file = mapping[normalized];

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 只允许安装器生成的文件名。
  return typeof file === 'string' && /^asset-\d{4,}$/.test(file) ? file : undefined;
}

export function sliderThumbForDirection(
  thumb: { normal?: string; left?: string; right?: string },
  direction: 'left' | 'right' | null,
): string | undefined {
  if (!thumb.normal) return undefined;

  return (direction === 'left' ? thumb.left : direction === 'right' ? thumb.right : undefined) ?? thumb.normal;
}
/** 与原版一致：收藏集保留卡牌，装扮将竖版空间背景作为启动海报。 */
export function bootCardSources(detail: BilibiliGarbSuitDetailResponse | CollectionThemeDetail): { name: string; image: string }[] {
  const cards = 'collection' in detail && Array.isArray(detail.collection.cards) ? detail.collection.cards : [];
  const sources = cards.map(card => ({ name: card.name, image: card.image }));
  const backgrounds = detail.suit_items?.space_bg;

  for (const entry of Array.isArray(backgrounds) ? backgrounds : []) {
    for (let index = 1; index <= 8; index++) {
      const image = entry.properties?.[`image${index}_portrait`];

      if (image?.trim()) sources.push({ name: entry.name || `卡牌 ${sources.length + 1}`, image });
    }
  }

  return sources;
}

