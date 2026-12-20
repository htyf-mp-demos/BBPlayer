import type { BilibiliGarbSuitDetailResponse } from '../../../../../github/BBPlayer/apps/mobile/src/types/apis/garb';
import type { CollectionThemeDetail } from './collection';

/** 与原版资源清单一致，仅收集装扮组件中的资源，不把颜色等普通字符串当作地址。 */
export function suitAssetUrls(detail: BilibiliGarbSuitDetailResponse | CollectionThemeDetail, cover: string | null): string[] {
  const urls = new Set<string>();

  const add = (value: string | null | undefined) => {
    if (!value) return;
    const candidate = value.startsWith('//') ? `https:${value}` : value;

    try {
      const url = new URL(candidate);

      if (url.protocol === 'https:' && !url.username && !url.password) urls.add(candidate);
    } catch { /* 非地址字段不属于资源。 */ }
  };

  add(cover);

  if ('collection' in detail) {
    for (const card of detail.collection.cards) {
      add(card.image);

      for (const video of card.videos) add(video);
    }
  }

  for (const entries of Object.values(detail.suit_items ?? {})) {
    if (!Array.isArray(entries)) continue;

    for (const entry of entries) {
      for (const value of Object.values(entry.properties ?? {})) {
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 远端响应的属性值需要在使用前校验。
        if (typeof value === 'string') add(value);
      }
    }
  }

  return [...urls];
}

export interface SkinInstallIO {
  mkdir(path: string): Promise<void>;
  download(url: string, path: string, signal: AbortSignal): Promise<void>;
  write(path: string, content: string): Promise<void>;
  move(from: string, to: string): Promise<void>;
  remove(path: string): Promise<void>;
}

/** 先完整下载到独立目录并写清单，成功后再移动，失败或取消时清理临时文件。 */
export async function stageSuitAssets(
  io: SkinInstallIO,
  detail: BilibiliGarbSuitDetailResponse | CollectionThemeDetail,
  cover: string | null,
  temporary: string,
  destination: string,
  signal: AbortSignal,
  progress?: (completed: number, total: number) => void,
) {
  const urls = suitAssetUrls(detail, cover);
  const mapping: Record<string, string> = {};
  const ensureActive = () => { if (signal.aborted) throw new Error('主题安装已取消'); };

  ensureActive();

  try {
    await io.mkdir(temporary);

    for (const [index, url] of urls.entries()) {
      ensureActive();
      const path = `asset-${String(index).padStart(4, '0')}`;
      await io.download(url, `${temporary}/${path}`, signal);
      mapping[url] = path;
      progress?.(index + 1, urls.length);
    }

    ensureActive();
    await io.write(`${temporary}/skin.json`, JSON.stringify({ detail, cover, mapping }));
    ensureActive();
    await io.move(temporary, destination);

    return mapping;
  } catch (error) {
    await io.remove(temporary).catch(() => {});
    throw error;
  }
}
