import * as FS from '@dr.pogodin/react-native-fs';
import { htyf } from '../../app.json';
import { mediaHeaders } from '../bilibili';
import { storage } from '../storage';
import { stageSuitAssets, type SkinInstallIO } from './install';
import { bootCardSources, skinAssetPath } from './assets';
import type { BilibiliGarbSuitDetailResponse } from '../../../../../github/BBPlayer/apps/mobile/src/types/apis/garb';
import type { CollectionThemeDetail } from './collection';

const root = `${FS.DocumentDirectoryPath}/${htyf.appid}/themes`;
const indexKey = 'appearance.installedSuits';
const activeKey = 'appearance.activeSuit';
const avatarPrefix = 'appearance.suitAvatar.';
const sliderPrefix = 'appearance.suitSlider.';
const skinPrefix = 'appearance.suitSkin.';
const bootCardPrefix = 'appearance.suitBootCard.';
const decorationPrefix = 'appearance.suitDecoration.';

export interface InstalledSuit { id: string; itemId: number; name: string; }

export function readInstalledSuits(): InstalledSuit[] {
  try {
    const value: unknown = JSON.parse(storage.getString(indexKey) ?? '[]');

    if (!Array.isArray(value)) return [];

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 本地存储可能被旧版本或损坏数据写入。
    return value.filter((item): item is InstalledSuit => item && typeof item.id === 'string' && /^(?:suit-\d+|collection-\d+-\d+)-[a-z0-9]+$/.test(item.id) && Number.isSafeInteger(item.itemId) && item.itemId > 0 && typeof item.name === 'string');
  } catch { return []; }
}

export function subscribeInstalledSuits(listener: () => void) {
  const subscription = storage.addOnValueChangedListener(key => { if (key === indexKey || key === activeKey || key.startsWith(avatarPrefix) || key.startsWith(sliderPrefix) || key.startsWith(skinPrefix) || key.startsWith(bootCardPrefix) || key.startsWith(decorationPrefix)) listener(); });

  return () => subscription.remove();
}

export const readActiveSuit = () => storage.getString(activeKey) ?? '';

export function readActiveAvatarIndex() {
  const id = readActiveSuit();
  const value = id ? storage.getNumber(`${avatarPrefix}${id}`) : undefined;

  return Number.isSafeInteger(value) && value !== undefined && value >= -1 ? value : 0;
}

export function selectAvatarFrame(index: number) {
  const id = readActiveSuit();

  if (!id || !Number.isSafeInteger(index) || index < -1 || !readInstalledSuits().some(suit => suit.id === id)) throw new Error('头像框选择无效');
  storage.set(`${avatarPrefix}${id}`, index);
}

export function readActiveSliderIndex() {
  const id = readActiveSuit();
  const value = id ? storage.getNumber(`${sliderPrefix}${id}`) : undefined;

  return Number.isSafeInteger(value) && value !== undefined && value >= -1 ? value : 0;
}

export function selectSliderThumb(index: number) {
  const id = readActiveSuit();

  if (!id || !Number.isSafeInteger(index) || index < -1 || !readInstalledSuits().some(suit => suit.id === id)) throw new Error('滑块选择无效');
  storage.set(`${sliderPrefix}${id}`, index);
}

export function readActiveSkinIndex() {
  const id = readActiveSuit();
  const value = id ? storage.getNumber(`${skinPrefix}${id}`) : undefined;

  return Number.isSafeInteger(value) && value !== undefined && value >= -1 ? value : 0;
}

export function selectSkin(index: number) {
  const id = readActiveSuit();

  if (!id || !Number.isSafeInteger(index) || index < -1 || !readInstalledSuits().some(suit => suit.id === id)) throw new Error('主题皮肤选择无效');
  storage.set(`${skinPrefix}${id}`, index);
}

export function readActiveBootCardIndex() {
  const id = readActiveSuit();
  const value = id ? storage.getNumber(`${bootCardPrefix}${id}`) : undefined;

  return Number.isSafeInteger(value) && value !== undefined && value >= 0 ? value : 0;
}

export function selectBootCard(index: number) {
  const id = readActiveSuit();

  if (!id || !Number.isSafeInteger(index) || index < 0 || !readInstalledSuits().some(suit => suit.id === id)) throw new Error('启动卡牌选择无效');
  storage.set(`${bootCardPrefix}${id}`, index);
}

export type SuitDecorationKind = 'thumbup' | 'loading';

export function readActiveDecorationIndex(kind: SuitDecorationKind) {
  const id = readActiveSuit();
  const value = id ? storage.getNumber(`${decorationPrefix}${kind}.${id}`) : undefined;

  return Number.isSafeInteger(value) && value !== undefined && value >= -1 ? value : 0;
}

export function selectDecoration(kind: SuitDecorationKind, index: number) {
  const id = readActiveSuit();

  if (!id || !Number.isSafeInteger(index) || index < -1 || !readInstalledSuits().some(suit => suit.id === id)) throw new Error('动画素材选择无效');
  storage.set(`${decorationPrefix}${kind}.${id}`, index);
}

export async function listSuitDecorations(id: string, kind: SuitDecorationKind): Promise<{ index: number; name: string; uri?: string }[]> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return [];

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const entries: { name: string; properties?: { image_preview?: string; image_preview_small?: string; loading_frame_url?: string } }[] = manifest.detail?.suit_items?.[kind];

    if (!Array.isArray(entries)) return [];

    return await Promise.all(entries.map(async (entry, index) => {
      const source = kind === 'thumbup' ? entry.properties?.image_preview : entry.properties?.image_preview_small || entry.properties?.loading_frame_url;
      const file = skinAssetPath(source, manifest.mapping ?? {});
      const uri = file && await FS.exists(`${root}/${id}/${file}`) ? `file://${root}/${id}/${file}` : undefined;

      return { index, name: entry.name || `${kind === 'thumbup' ? '点赞动画' : '刷新动画'} ${index + 1}`, uri };
    }));
  } catch { return []; }
}

/** 读取已安装的点赞动效，限制体积并仅使用安装清单中的资源。 */
export async function readSuitThumbUpAnimation(id: string, index: number): Promise<string | undefined> {
  if (!readInstalledSuits().some(suit => suit.id === id) || !Number.isSafeInteger(index) || index < 0) return undefined;

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const file = skinAssetPath(manifest.detail?.suit_items?.thumbup?.[index]?.properties?.image_ani, manifest.mapping ?? {});

    if (!file) return undefined;

    const path = `${root}/${id}/${file}`;
    const info = await FS.stat(path);

    if (!info.isFile() || info.size <= 0 || info.size > 8 * 1024 * 1024) return undefined;

    return await FS.readFile(path, 'base64');
  } catch { return undefined; }
}

/** 收藏集卡牌和装扮的竖版空间背景都可作为启动海报。 */
export async function listSuitBootCards(id: string): Promise<{ index: number; name: string; uri?: string }[]> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return [];

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const sources = bootCardSources(manifest.detail);

    return await Promise.all(sources.map(async (source, index) => {
      const file = skinAssetPath(source.image, manifest.mapping ?? {});
      const uri = file && await FS.exists(`${root}/${id}/${file}`) ? `file://${root}/${id}/${file}` : undefined;

      return { index, name: source.name || `卡牌 ${index + 1}`, uri };
    }));
  } catch { return []; }
}

export function selectSuit(id: string) {
  if (id && !readInstalledSuits().some(suit => suit.id === id)) throw new Error('主题不存在');
  storage.set(activeKey, id);
}

/** 仅从已登记主题目录读取固定格式的本地资源文件。 */
export async function readSuitHeader(id: string, index = 0): Promise<{ image?: string; color?: string }> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return {};

  if (!Number.isSafeInteger(index) || index < 0) return {};

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const properties = manifest.detail?.suit_items?.skin?.[index]?.properties;
    const file = skinAssetPath(properties?.head_bg, manifest.mapping ?? {});
    const image = file && await FS.exists(`${root}/${id}/${file}`) ? `file://${root}/${id}/${file}` : undefined;
    const candidate = properties?.color;
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 颜色来自清单文件，使用前先校验。
    const color = typeof candidate === 'string' && /^#[\da-f]{6}([\da-f]{2})?$/i.test(candidate) ? candidate : properties?.color_mode === 'dark' ? '#ffffff' : properties?.color_mode === 'light' ? '#212121' : undefined;

    return { image, color };
  } catch { return {}; }
}

export async function listSuitSkins(id: string): Promise<{ index: number; name: string; uri?: string }[]> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return [];

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const entries: BilibiliGarbSuitDetailResponse['suit_items']['skin'] = manifest.detail?.suit_items?.skin;

    if (!Array.isArray(entries)) return [];

    return await Promise.all(entries.map(async (entry, index) => ({ index, name: entry.name || `主题 ${index + 1}`, uri: (await readSuitHeader(id, index)).image })));
  } catch { return []; }
}

export type SuitTabIcons = Partial<Record<'search' | 'library' | 'my', { normal?: string; selected?: string }>>;

export interface SuitSliderThumb { normal?: string; left?: string; right?: string }

/** 主题装扮中的 card 对应原版头像框。 */
export async function readSuitAvatarFrame(id: string, index = 0): Promise<string | undefined> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return undefined;

  if (!Number.isSafeInteger(index) || index < 0) return undefined;

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const file = skinAssetPath(manifest.detail?.suit_items?.card?.[index]?.properties?.image, manifest.mapping ?? {});

    return file && await FS.exists(`${root}/${id}/${file}`) ? `file://${root}/${id}/${file}` : undefined;
  } catch { return undefined; }
}

export async function listSuitAvatarFrames(id: string): Promise<{ index: number; name: string; uri?: string }[]> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return [];

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const entries: BilibiliGarbSuitDetailResponse['suit_items']['card'] = manifest.detail?.suit_items?.card;

    if (!Array.isArray(entries)) return [];

    return await Promise.all(entries.map(async (entry, index) => ({ index, name: entry.name || `头像框 ${index + 1}`, uri: await readSuitAvatarFrame(id, index) })));
  } catch { return []; }
}

/** 读取所选播放图标的普通、向左和向右拖动素材。 */
export async function readSuitSliderThumb(id: string, index = 0): Promise<SuitSliderThumb> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return {};

  if (!Number.isSafeInteger(index) || index < 0) return {};

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const props = manifest.detail?.suit_items?.play_icon?.[index]?.properties ?? {};

    // oxlint-disable-next-line anti-slop/no-unknown-parameters -- 外部清单字段需要逐项验证。
    const find = async (source: unknown) => {
      const file = skinAssetPath(source, manifest.mapping ?? {});

      return file && await FS.exists(`${root}/${id}/${file}`) ? `file://${root}/${id}/${file}` : undefined;
    };

    const [normal, left, right] = await Promise.all([find(props.middle_png), find(props.drag_left_png), find(props.drag_right_png)]);

    return { normal, left, right };
  } catch { return {}; }
}

export async function listSuitSliderThumbs(id: string): Promise<{ index: number; name: string; uri?: string }[]> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return [];

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const entries: BilibiliGarbSuitDetailResponse['suit_items']['play_icon'] = manifest.detail?.suit_items?.play_icon;

    if (!Array.isArray(entries)) return [];

    return await Promise.all(entries.map(async (entry, index) => ({ index, name: entry.name || `滑块 ${index + 1}`, uri: (await readSuitSliderThumb(id, index)).normal })));
  } catch { return []; }
}

/** 复用原版首页、频道和我的图标对应关系，缺失资源时由界面使用默认图标。 */
export async function readSuitTabIcons(id: string, index = 0): Promise<SuitTabIcons> {
  if (!readInstalledSuits().some(suit => suit.id === id)) return {};

  if (!Number.isSafeInteger(index) || index < 0) return {};

  try {
    const manifest = JSON.parse(await FS.readFile(`${root}/${id}/skin.json`, 'utf8'));
    const props = manifest.detail?.suit_items?.skin?.[index]?.properties ?? {};

    const pairs = [
      ['search', props.tail_icon_main, props.tail_icon_selected_main],
      ['library', props.tail_icon_channel, props.tail_icon_selected_channel],
      ['my', props.tail_icon_myself, props.tail_icon_selected_myself],
    ] as const;

    const icons: SuitTabIcons = {};

    for (const [tab, normalSource, selectedSource] of pairs) {
      // oxlint-disable-next-line anti-slop/no-unknown-parameters -- 素材字段来自未可信清单，路径解析会校验。
      const find = async (source: unknown) => {
        const file = skinAssetPath(source, manifest.mapping ?? {});

        return file && await FS.exists(`${root}/${id}/${file}`) ? `file://${root}/${id}/${file}` : undefined;
      };

      const [normal, selected] = await Promise.all([find(normalSource), find(selectedSource)]);

      if (normal || selected) icons[tab] = { normal, selected };
    }

    return icons;
  } catch { return {}; }
}

export async function removeSuit(id: string) {
  if (!readInstalledSuits().some(suit => suit.id === id)) return;
  await io.remove(`${root}/${id}`);

  if (readActiveSuit() === id) selectSuit('');
  storage.remove(`${avatarPrefix}${id}`);
  storage.remove(`${sliderPrefix}${id}`);
  storage.remove(`${skinPrefix}${id}`);
  storage.remove(`${bootCardPrefix}${id}`);
  storage.remove(`${decorationPrefix}thumbup.${id}`);
  storage.remove(`${decorationPrefix}loading.${id}`);
  storage.set(indexKey, JSON.stringify(readInstalledSuits().filter(suit => suit.id !== id)));
}

const io: SkinInstallIO = {
  mkdir: path => FS.mkdir(path),
  async download(url, path, signal) {
    const maxBytes = 40 * 1024 * 1024;

    const job = FS.downloadFile({
      fromUrl: url, toFile: path, headers: mediaHeaders, connectionTimeout: 15000, readTimeout: 30000,
      begin: event => { if (event.contentLength > maxBytes) FS.stopDownload(event.jobId); },
      progress: event => { if (event.bytesWritten > maxBytes) FS.stopDownload(event.jobId); },
    });

    const stop = () => FS.stopDownload(job.jobId);
    signal.addEventListener('abort', stop, { once: true });

    if (signal.aborted) stop();

    try {
      const result = await job.promise;

      if (signal.aborted || result.statusCode < 200 || result.statusCode >= 300 || result.bytesWritten <= 0 || result.bytesWritten > maxBytes) throw new Error('主题资源下载失败');
    } finally { signal.removeEventListener('abort', stop); }
  },
  write: (path, value) => FS.writeFile(path, value, 'utf8'),
  move: FS.moveFile,
  async remove(path) { if (await FS.exists(path)) await FS.unlink(path); },
};

/** 每次安装使用独立目录；索引写入失败时清理已完成的目录。 */
export async function installSuit(detail: BilibiliGarbSuitDetailResponse | CollectionThemeDetail, cover: string | null, signal: AbortSignal, progress?: (completed: number, total: number) => void) {
  if (!Number.isSafeInteger(detail.item_id) || detail.item_id <= 0) throw new Error('装扮编号无效');
  const source = 'collection' in detail ? `collection-${detail.collection.actId}-${detail.collection.lotteryId}` : `suit-${detail.item_id}`;
  const id = `${source}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const destination = `${root}/${id}`;
  const temporary = `${root}/.${id}.tmp`;
  await FS.mkdir(root);
  await stageSuitAssets(io, detail, cover, temporary, destination, signal, progress);

  try {
    if (signal.aborted) throw new Error('主题安装已取消');
    const installed = { id, itemId: detail.item_id, name: detail.name || '未命名装扮' };
    storage.set(indexKey, JSON.stringify([...readInstalledSuits(), installed]));

    return installed;
  } catch (error) {
    await io.remove(destination).catch(() => {});
    throw error;
  }
}
