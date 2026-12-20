import md5 from 'md5';
import { orderCdnUrls, type CdnPreference } from './cdn.ts';
import type { CommentEmote } from './comment-media';
import { emitRuntimeEvent } from './logs/events.ts';
import { withPlaybackTimeout } from './features/player/utils/requestTimeout.ts';
import { mapGarbSearchItem, type GarbSearchItem } from './theme/search.ts';
import type { BilibiliGarbSuitDetailResponse, BilibiliGarbBenefitResponse } from '../../../../github/BBPlayer/apps/mobile/src/types/apis/garb';
import type { BilibiliGarbAssetBagResponse } from '../../../../github/BBPlayer/apps/mobile/src/types/apis/bilibili';
import { buildCollectionDetail } from './theme/collection.ts';
import { decodeSearchText, decodeSearchVideoTitle } from './search-html.ts';

export interface VideoResult {
  bvid: string;
  title: string;
  author: string;
  mid?: number;
  pic?: string;
  description?: string;
  duration?: number | string;
  /** 原版歌单中的分 P；普通搜索结果可不指定。 */
  cid?: number;
  mainTrackTitle?: string;
  pageCount?: number;
  /** 远端已失效的视频仍保留在歌单中，但不能播放或下载。 */
  unavailable?: boolean;
  type?: string;
  typeid?: string | number;
  /** 共享歌单增量同步使用的服务端标识和排序键。 */
  sharedUniqueKey?: string;
  sharedSortKey?: string;
}

export interface Part {
  cid: number;
  page: number;
  part: string;
  duration?: number;
}

/** B 站装扮搜索沿用原版的关键词和分页参数。 */
export async function searchGarbSkins(keyword: string, page: number, signal: AbortSignal) {
  const query = new URLSearchParams({ key_word: keyword, pn: String(page), ps: '5' });

  const data = await request<{ list?: GarbSearchItem[] | null; pn: number; ps: number; total: number }>(
    `/x/garb/v2/mall/home/search?${query.toString()}`, signal,
  );

  return {
    items: Array.isArray(data.list) ? data.list.filter(Boolean).map(mapGarbSearchItem) : [],
    hasMore: data.pn * data.ps < data.total,
  };
}

/** 获取原版主题装扮的资源清单；收藏集使用另一套接口。 */
export async function getGarbSuitDetail(itemId: number, signal: AbortSignal) {
  const query = new URLSearchParams({ item_id: String(itemId) });

  return request<BilibiliGarbSuitDetailResponse>(`/x/garb/v2/mall/suit/detail?${query.toString()}`, signal);
}

/** 收藏集奖励组件使用原版的 asset_bag 和 benefit 接口逐项解析。 */
export async function getGarbCollectionDetail(actId: number, lotteryId: number, name: string, signal: AbortSignal) {
  const query = new URLSearchParams({ act_id: String(actId), lottery_id: String(lotteryId) });
  const bag = await request<BilibiliGarbAssetBagResponse>(`/x/vas/dlc_act/asset_bag?${query.toString()}`, signal);

  return buildCollectionDetail(actId, lotteryId, name, bag, async itemId => {
    const params = new URLSearchParams({ item_id: itemId, part: 'emoji_package' });
    return request<BilibiliGarbBenefitResponse | null>(`/x/garb/v2/user/suit/benefit?${params.toString()}`, signal, false, true);
  });
}

let apiCookie = '';

/** 设置后续 B 站接口使用的登录凭据。 */
export function setApiCookie(cookie: string) {
  apiCookie = cookie;
  signingKey = undefined;
}

const origin = 'https://api.bilibili.com';
/** 与原版音频和封面请求保持一致，避免媒体播放器使用宿主默认 UA。 */
export const mediaHeaders = {
  Referer: 'https://www.bilibili.com/',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0',
};
const apiHeaders = {
  ...mediaHeaders,
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  Origin: 'https://www.bilibili.com',
};

const mixinOrder = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49,
  33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40, 61,
  26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36,
  20, 34, 44, 52,
];

async function request<T>(
  path: string,
  signal: AbortSignal,
  allowSignedOut = false,
  allowNull = false,
  skipCookie = false,
): Promise<T> {
  try {
    const response = await fetch(origin + path, {
      headers: { ...apiHeaders, ...(skipCookie ? {} : { Cookie: apiCookie }) },
      signal,
    });
    if (!response.ok)
      throw new Error(`哔哩哔哩请求失败（HTTP ${response.status}）`);
    const payload = (await response.json()) as {
      code: number;
      message?: string;
      data?: T;
    };
    if (
      (payload.code !== 0 && !(allowSignedOut && payload.code === -101)) ||
      (payload.data == null && !allowNull)
    ) {
      throw new Error(payload.message || `哔哩哔哩请求失败（${payload.code}）`);
    }
    return payload.data as T;
  } catch (error) {
    if (!signal.aborted) emitRuntimeEvent('warning', 'bilibili.request.failed');
    throw error;
  }
}

let signingKey: { value: string; day: string } | undefined;

/** 沿用源应用的 WBI 参数顺序及字符过滤。签名密钥按本地日期轮换。 */
async function signedQuery(
  params: Record<string, string | number>,
  signal: AbortSignal,
) {
  const day = new Date().toDateString();
  if (signingKey?.day !== day) {
    const { wbi_img } = await request<{
      wbi_img: { img_url: string; sub_url: string };
    }>('/x/web-interface/nav', signal, true);
    const keys = [wbi_img.img_url, wbi_img.sub_url]
      .map(url => url.slice(url.lastIndexOf('/') + 1, url.lastIndexOf('.')))
      .join('');
    signingKey = {
      value: mixinOrder
        .map(index => keys[index])
        .join('')
        .slice(0, 32),
      day,
    };
  }
  const values: Record<string, string | number> = {
    ...params,
    wts: Math.round(Date.now() / 1000),
  };
  const query = Object.keys(values)
    .sort()
    .map(key => {
      return `${encodeURIComponent(key)}=${encodeURIComponent(String(values[key]).replace(/[!'()*]/g, ''))}`;
    })
    .join('&');
  return `${query}&w_rid=${md5(query + signingKey.value)}`;
}

/** 以 B 站视频搜索的页号查询，过滤没有 BV 号的课堂条目。 */
export async function searchVideos(
  keyword: string,
  page: number,
  signal: AbortSignal,
  skipCookie = false,
) {
  const query = await signedQuery(
    { keyword, page, search_type: 'video' },
    signal,
  );
  const data = await request<{ result?: VideoResult[]; numPages: number }>(
    `/x/web-interface/wbi/search/type?${query}`,
    signal,
    false,
    false,
    skipCookie,
  );
  return {
    videos: (data.result ?? [])
      .filter(item => item.type !== 'ketang' && item.bvid)
      .map(item => ({
        ...item,
        title: decodeSearchVideoTitle(item.title),
      })),
    hasMore: page < data.numPages,
  };
}

/** 返回稿件原有分 P 顺序和各分 P 的 CID。 */
export async function getParts(bvid: string, signal: AbortSignal) {
  const parts = await request<Part[]>(
    `/x/player/pagelist?bvid=${encodeURIComponent(bvid)}`,
    signal,
  );

  const seen = new Set<number>();

  if (!Array.isArray(parts) || parts.some((part, index) => {
    if (!part || !Number.isSafeInteger(part.cid) || part.cid <= 0 ||
        part.page !== index + 1 || seen.has(part.cid) ||
        (part.duration !== undefined && (!Number.isFinite(part.duration) || part.duration < 0))) return true;

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- B 站响应在网络边界仍需校验标题类型。
    if (typeof part.part !== 'string') return true;

    seen.add(part.cid);

    return false;
  })) throw new Error('视频分 P 数据不完整，请重试');

  return parts;
}

export interface BilibiliSubtitleTrack {
  id: number;
  id_str?: string;
  lan: string;
  lan_doc: string;
  subtitle_url: string;
  ai_type?: number;
  ai_status?: number;
}
export interface BilibiliSubtitleBody {
  body: { from: number; to: number; content: string }[];
}
export async function getVideoPlayerInfo(
  bvid: string,
  cid: number,
  signal: AbortSignal,
) {
  return request<{
    view_points?: import('./features/player/utils/chapters').VideoViewPoint[];
    subtitle?: { subtitles?: BilibiliSubtitleTrack[] };
  }>(`/x/player/v2?bvid=${encodeURIComponent(bvid)}&cid=${cid}`, signal);
}
export async function getVideoViewPoints(
  bvid: string,
  cid: number,
  signal: AbortSignal,
) {
  const data = await getVideoPlayerInfo(bvid, cid, signal);
  return Array.isArray(data.view_points) ? data.view_points : [];
}
/** 字幕 URL 来自播放器信息；限制来源且不发送账号凭据。 */
export async function getSubtitle(
  url: string,
  signal: AbortSignal,
): Promise<BilibiliSubtitleBody> {
  const target = new URL(url.startsWith('//') ? `https:${url}` : url);
  if (
    target.protocol !== 'https:' ||
    !['hdslb.com', 'bilibili.com'].some(
      host => target.hostname === host || target.hostname.endsWith(`.${host}`),
    )
  )
    throw new Error('无效的 B 站字幕地址');
  const response = await fetch(target.href, {
    signal,
    credentials: 'omit',
    headers: apiHeaders,
  });
  if (!response.ok) throw new Error(`字幕请求失败：${response.status}`);
  const data = (await response.json()) as BilibiliSubtitleBody;
  if (!Array.isArray(data.body)) throw new Error('字幕格式无效');
  return data;
}

/** 获取视频识别出的背景音乐名称；接口无识别结果时返回空值。 */
export async function getRecognizedMusicName(
  bvid: string,
  cid: number,
  signal: AbortSignal,
) {
  const data = await request<{ bgm_info?: { music_title?: string } }>(
    `/x/player/v2?bvid=${encodeURIComponent(bvid)}&cid=${cid}`,
    signal,
  );
  const title = data.bgm_info?.music_title?.trim();
  return title ? (/《(.+?)》/.exec(title)?.[1] ?? title) : undefined;
}

import { normalAudioQuality, playbackAudioStreams, selectAudioStream, type AudioCandidateQuality, type AudioDash, type AudioQuality } from './audio-quality.ts';

/** 丢弃单个无效地址，不影响同组备用节点；保留原始路径与查询参数。 */
function playableAudioUrls(values: unknown[]): string[] {
  return values.flatMap(value => {
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 接口响应是外部数据，地址在使用前校验类型。
    if (typeof value !== 'string') return [];
    const candidate = value.startsWith('//') ? `https:${value}` : value;

    if (!/^https:\/\//i.test(candidate) || /\s/.test(candidate)) return [];

    for (let index = 0; index < candidate.length; index++) {
      if (candidate.charCodeAt(index) < 32) return [];
    }

    try {
      const url = new URL(candidate);

      return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password ? [candidate] : [];
    } catch {
      return [];
    }
  });
}

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- 响应字段来自外部接口，先校验数组再解析每个地址。
function audioBackupEntries(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function reportLoudness(data: { volume?: { measured_i?: number } }, signal: AbortSignal, report?: (value: number) => void) {
  const measured = data.volume?.measured_i;

  if (!signal.aborted && measured !== undefined && Number.isFinite(measured)) {
    try { report?.(measured); } catch { /* 响度缓存失败不能阻止播放。 */ }
  }
}

/** 获取单段渐进式 MP4，供播放失败后的最后回退使用。 */
export async function getProgressiveAudioUrls(
  bvid: string,
  cid: number,
  signal: AbortSignal,
  cdnPreference: CdnPreference = 'auto',
  onLoudness?: (value: number) => void,
) {
  const query = await signedQuery({
    bvid, cid, fnver: 0, fourk: 1, voice_balance: 1,
    qn: 80, fnval: 1, platform: 'html5',
  }, signal);

  const data = await request<{ durl?: { url: string; backup_url?: string[] }[]; volume?: { measured_i?: number } }>(
    `/x/player/wbi/playurl?${query}`, signal,
  );

  const segment = Array.isArray(data.durl) && data.durl.length === 1 ? data.durl[0] : undefined;

  const urls = [...new Set(orderCdnUrls(
    playableAudioUrls([segment?.url, ...audioBackupEntries(segment?.backup_url)]),
    cdnPreference,
  ))];

  if (!urls.length) throw new Error('当前分 P 没有可播放的音频流');

  reportLoudness(data, signal, onLoudness);

  return urls;
}

/** 按所选音质解析 DASH 音轨。旧式流只有单段时才可直接播放。 */
export async function getAudioUrls(
  bvid: string,
  cid: number,
  signal: AbortSignal,
  audioQuality: AudioQuality = 30280,
  cdnPreference: CdnPreference = 'auto',
  includeQualityFallback = false,
  onLoudness?: (value: number) => void,
  onCandidates?: (candidates: AudioCandidateQuality[]) => void,
) {
  const query = await signedQuery(
    {
      bvid,
      cid,
      fnval: 4048,
      fnver: 0,
      fourk: 1,
      qlt: normalAudioQuality(audioQuality),
      voice_balance: 1,
    },
    signal,
  );

  let data: {
    dash?: AudioDash;
    durl?: { url: string; backup_url?: string[] }[];
    volume?: { measured_i?: number };
  };

  try {
    data = includeQualityFallback
      ? await withPlaybackTimeout(signal, dashSignal => request(`/x/player/wbi/playurl?${query}`, dashSignal), 15000, 'DASH 音源请求超时')
      : await request(`/x/player/wbi/playurl?${query}`, signal);
  } catch (cause) {
    if (!includeQualityFallback || signal.aborted) throw cause;

    try {
      return await getProgressiveAudioUrls(bvid, cid, signal, cdnPreference, onLoudness);
    } catch {
      throw cause;
    }
  }

  const track = selectAudioStream(data.dash, audioQuality);

  const legacy = Array.isArray(data.durl) && data.durl.length === 1 ? data.durl[0] : undefined;

  const candidates = includeQualityFallback
    ? playbackAudioStreams(data.dash, audioQuality)
    : track ? [track] : [];

  const groups = candidates.length ? candidates.map(item => ({ quality: item.id, urls: [
    item.baseUrl, item.base_url,
    ...audioBackupEntries(item.backupUrl), ...audioBackupEntries(item.backup_url),
  ] })) : [{ quality: undefined, urls: [legacy?.url, ...audioBackupEntries(legacy?.backup_url)] }];

  const usable: string[] = [];
  const reported: AudioCandidateQuality[] = [];
  const seen = new Set<string>();

  for (const group of groups) {
    for (const url of orderCdnUrls(playableAudioUrls(group.urls), cdnPreference)) {
      if (seen.has(url)) continue;
      seen.add(url);
      usable.push(url);

      if (group.quality !== undefined) reported.push({ url, quality: group.quality });
    }
  }

  // 部分响应同时包含空 DASH 和可播放的单段地址，优先复用已有结果。
  if (!usable.length && legacy) {
    const existing = [...new Set(orderCdnUrls(
      playableAudioUrls([legacy.url, ...audioBackupEntries(legacy.backup_url)]),
      cdnPreference,
    ))];

    if (existing.length) {
      reportLoudness(data, signal, onLoudness);

      return existing;
    }
  }

  // 原版在没有可用 DASH 音轨时使用渐进式 MP4；多段 durl 不能当作单曲播放。
  if (!usable.length && includeQualityFallback) {
    return getProgressiveAudioUrls(bvid, cid, signal, cdnPreference, onLoudness);
  }

  if (!usable.length) throw new Error('当前分 P 没有可播放的音频流');

  reportLoudness(data, signal, onLoudness);

  if (!signal.aborted) {
    try { onCandidates?.(reported); } catch { /* 展示信息失败不能阻止播放。 */ }
  }

  return usable;
}

/** 查询 B 站搜索建议，失败交由调用方显示空状态。 */
export async function getSearchSuggestions(
  term: string,
  signal: AbortSignal,
): Promise<string[]> {
  const params = new URLSearchParams({ main_ver: 'v1', term });
  const response = await fetch(
    `https://s.search.bilibili.com/main/suggest?${params}`,
    {
      headers: apiHeaders,
      signal,
    },
  );
  if (!response.ok)
    throw new Error(`搜索建议请求失败（HTTP ${response.status}）`);
  const data = (await response.json()) as {
    code: number;
    result?: { tag?: { value: string }[] };
  };
  if (data.code !== 0) throw new Error('搜索建议请求失败');
  return (data.result?.tag ?? []).map(item => item.value);
}

/** B 站搜索结果中的 UP 主信息。 */
export interface SearchUser {
  mid: number;
  uname: string;
  upic?: string;
  usign?: string;
  level?: number;
  fans?: number;
  videos?: number;
}

/** 查询与搜索词相关的 UP 主。 */
export async function searchUsers(
  keyword: string,
  signal: AbortSignal,
): Promise<SearchUser[]> {
  const query = await signedQuery(
    { keyword, page: 1, search_type: 'bili_user' },
    signal,
  );
  const data = await request<{ result?: SearchUser[] }>(
    `/x/web-interface/wbi/search/type?${query}`,
    signal,
  );
  return (data.result ?? []).map(user => ({
    ...user,
    uname: decodeSearchText(user.uname),
    usign: user.usign ? decodeSearchText(user.usign) : user.usign,
  }));
}

/** 按页获取 UP 主投稿，支持按标题筛选。 */
export async function getUploaderVideos(
  mid: number,
  keyword: string,
  page: number,
  signal: AbortSignal,
) {
  const query = await signedQuery({ mid, keyword, pn: page, ps: 30 }, signal);
  const data = await request<{
    list: {
      vlist: {
        bvid: string;
        title: string;
        author: string;
        pic?: string;
        length?: string;
      }[];
    };
    page: { count: number; ps: number; pn: number };
  }>(`/x/space/wbi/arc/search?${query}`, signal);
  return {
    videos: data.list.vlist.map(item => ({
      ...item,
      mid,
      ...(item.length ? { duration: item.length } : {}),
    })),
    count: data.page.count,
    hasMore: data.page.pn * data.page.ps < data.page.count,
  };
}

/** 评论及楼中楼使用的公开字段。 */
export interface Comment {
  rpid: number;
  mid: number;
  ctime?: number;
  member: { uname: string; avatar?: string };
  content: {
    message: string;
    emote?: Record<string, CommentEmote>;
    pictures?: { img_src: string }[];
  };
  replies?: Comment[] | null;
  like: number;
  action: number;
  rcount: number;
}

/** 将 BV 号还原为评论接口需要的 AV 号。 */
export function bvToAv(bvid: string): number {
  const alphabet = 'FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf';
  if (
    !/^BV[0-9A-Za-z]{10}$/.test(bvid) ||
    [...bvid.slice(3)].some(char => !alphabet.includes(char))
  ) {
    throw new Error('无效的视频编号');
  }
  const chars = Array.from(bvid);
  [chars[3], chars[9]] = [chars[9], chars[3]];
  [chars[4], chars[7]] = [chars[7], chars[4]];
  const number = chars
    .slice(3)
    .reduce((value, char) => value * 58n + BigInt(alphabet.indexOf(char)), 0n);
  return Number((number & 2251799813685247n) ^ 23442827791579n);
}

/** 获取评论游标页。 */
export async function getComments(
  bvid: string,
  next: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    oid: String(bvToAv(bvid)),
    type: '1',
    mode: '3',
    next: String(next),
    plat: '1',
  });
  return request<{
    replies: Comment[] | null;
    cursor: { next: number; is_end: boolean };
  }>(`/x/v2/reply/main?${params}`, signal);
}

/** 获取楼中楼页及其根评论。 */
export async function getCommentReplies(
  bvid: string,
  root: number,
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    oid: String(bvToAv(bvid)),
    type: '1',
    root: String(root),
    pn: String(page),
    ps: '20',
  });
  return request<{
    replies: Comment[] | null;
    root: Comment;
    page: { num: number; size: number; count: number };
  }>(`/x/v2/reply/reply?${params}`, signal);
}

/** 获取稿件标题与作者，用于从 BV 号或视频链接进入播放。 */
export async function getVideo(
  bvid: string,
  signal: AbortSignal,
): Promise<VideoResult> {
  const data = await request<{
    bvid: string;
    title: string;
    owner: { name: string; mid?: number };
    pic?: string;
    desc?: string;
    videos?: number;
  }>(`/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, signal);
  return {
    bvid: data.bvid,
    title: data.title,
    author: data.owner.name,
    mid: data.owner.mid,
    pic: data.pic,
    description: data.desc,
    pageCount: Number.isSafeInteger(data.videos) && data.videos! > 0 ? data.videos : undefined,
  };
}

/** 获取当前 B 站登录状态及用户资料。 */
export async function getAccount(signal: AbortSignal) {
  return request<{
    isLogin: boolean;
    mid: number;
    uname: string;
    face?: string;
    vipStatus?: number;
    vip?: { status?: number };
  }>('/x/web-interface/nav', signal, true);
}

/** 获取用户创建的收藏夹。 */
export async function getFavoriteFolders(mid: number, signal: AbortSignal) {
  const data = await request<{
    list: { id: number; title: string; media_count: number }[] | null;
  }>(`/x/v3/fav/folder/created/list-all?up_mid=${mid}`, signal);
  return data.list ?? [];
}

export interface FollowedCollection {
  id: number;
  title: string;
  cover?: string;
  attr: number;
  state: number;
  media_count: number;
  upper?: { name: string };
}

/** 与原版一致地分页读取追更的合集及收藏夹。 */
export async function getFollowedCollections(
  mid: number,
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    pn: String(page),
    ps: '20',
    up_mid: String(mid),
    platform: 'web',
  });
  const data = await request<{
    list: FollowedCollection[] | null;
    count: number;
    has_more: boolean;
  }>(`/x/v3/fav/folder/collected/list?${params}`, signal);
  return { list: data.list ?? [], count: data.count, hasMore: data.has_more };
}

export interface FavoriteMedia {
  id: number;
  bvid: string;
  title: string;
  type: number;
  attr: number;
  upper?: { name: string; mid?: number };
  cover?: string;
  duration?: number;
  page?: number;
}

/** 获取收藏夹分页，保留失效或非视频条目供页面显示。 */
export async function getFavoritePage(
  id: number,
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    media_id: String(id),
    pn: String(page),
    ps: '40',
  });
  return request<{
    medias: FavoriteMedia[] | null;
    has_more: boolean;
    info?: {
      title: string;
      cover?: string;
      intro?: string;
      media_count?: number;
      upper?: { name: string; mid?: number };
    } | null;
  }>(`/x/v3/fav/resource/list?${params}`, signal);
}

/** 按原版范围搜索当前或全部收藏夹中的视频。 */
export function searchFavoriteItems(
  id: number,
  keyword: string,
  scope: 'all' | 'this',
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    media_id: String(id),
    pn: String(page),
    ps: '40',
    keyword,
    type: scope === 'all' ? '1' : '0',
  });
  return request<{ medias: FavoriteMedia[] | null; has_more: boolean }>(
    `/x/v3/fav/resource/list?${params}`,
    signal,
  );
}

/** 发送携带当前账号 CSRF 的表单请求，服务端失败时抛出错误。 */
async function postWithCsrf(path: string, data: Record<string, string>, acceptedCodes: number[] = []) {
  const csrf = apiCookie
    .split(';')
    .map(item => item.trim())
    .find(item => item.startsWith('bili_jct='))
    ?.slice(9);
  if (!csrf) throw new Error('请先登录 B 站账号');
  const response = await fetch(origin + path, {
    method: 'POST',
    headers: {
      ...apiHeaders,
      Cookie: apiCookie,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ ...data, csrf }).toString(),
  });
  if (!response.ok) throw new Error(`B 站请求失败（HTTP ${response.status}）`);
  const result = (await response.json()) as { code: number; message?: string };
  if (result.code !== 0 && !acceptedCodes.includes(result.code))
    throw new Error(result.message || `B 站请求失败（${result.code}）`);
}

/** 读取视频在当前账号下的点赞状态。 */
export async function getVideoLike(bvid: string, signal: AbortSignal): Promise<boolean> {
  const params = new URLSearchParams({ bvid });
  const result = await request<0 | 1>(`/x/web-interface/archive/has/like?${params.toString()}`, signal);

  return result === 1;
}

/** 点赞和取消点赞；原版将重复点赞视为成功。 */
export function setVideoLike(bvid: string, liked: boolean) {
  return postWithCsrf('/x/web-interface/archive/like', { bvid, like: liked ? '1' : '2' }, liked ? [65006] : []);
}

/** 创建公开收藏夹。 */
export function createFavoriteFolder(title: string) {
  return postWithCsrf('/x/v3/fav/folder/add', {
    title,
    intro: '',
    privacy: '0',
    cover: '',
  });
}

/** 将视频从指定收藏夹移除。 */
export function removeFavoriteVideo(folderId: number, bvid: string) {
  return postWithCsrf('/x/v3/fav/resource/batch-del', {
    resources: `${bvToAv(bvid)}:2`,
    media_id: String(folderId),
    platform: 'web',
  });
}

/** 与原版一样按批次从收藏夹移除视频。 */
export function removeFavoriteVideos(folderId: number, bvids: readonly string[]) {
  if (!bvids.length || bvids.length > 20) throw new Error('收藏夹删除批次无效');

  return postWithCsrf('/x/v3/fav/resource/batch-del', {
    resources: bvids.map(bvid => `${bvToAv(bvid)}:2`).join(','),
    media_id: String(folderId),
    platform: 'web',
  });
}

/** 一次提交视频在多个收藏夹中的变更，与原版请求一致。 */
export function updateVideoFavoriteFolders(bvid: string, added: readonly number[], removed: readonly number[]) {
  return postWithCsrf('/x/v3/fav/resource/deal', {
    rid: String(bvToAv(bvid)),
    add_media_ids: added.join(','),
    del_media_ids: removed.join(','),
    type: '2',
  });
}

/** 将视频添加到指定收藏夹。 */
export function addFavoriteVideo(folderId: number, bvid: string) {
  return postWithCsrf('/x/v3/fav/resource/deal', {
    rid: String(bvToAv(bvid)),
    add_media_ids: String(folderId),
    del_media_ids: '',
    type: '2',
  });
}

export interface VideoFavoriteFolder {
  id: number;
  title: string;
  media_count: number;
  fav_state: number;
}

/** 获取视频在用户各收藏夹中的状态。 */
export async function getVideoFavoriteFolders(
  mid: number,
  bvid: string,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    up_mid: String(mid),
    rid: String(bvToAv(bvid)),
    type: '2',
  });
  const data = await request<{ list: VideoFavoriteFolder[] | null }>(
    `/x/v3/fav/folder/created/list-all?${params}`,
    signal,
  );
  return data.list ?? [];
}

/** 取消视频在指定 B 站收藏夹中的收藏。 */
export function uncollectFavoriteVideo(folderId: number, bvid: string) {
  return postWithCsrf('/x/v3/fav/resource/deal', {
    rid: String(bvToAv(bvid)),
    add_media_ids: '',
    del_media_ids: String(folderId),
    type: '2',
  });
}

/** 获取当前账号的稍后再看列表。 */
export async function getToView(signal: AbortSignal) {
  return request<{
    count: number;
    list: {
      aid: number;
      bvid: string;
      title: string;
      owner: { name: string; mid?: number };
      pic?: string;
      cid?: number;
      progress: number;
      duration: number;
    }[];
  }>('/x/v2/history/toview', signal);
}

/** 删除指定视频或全部已观看视频。 */
export function deleteToView(aid: number | 'viewed') {
  return postWithCsrf(
    '/x/v2/history/toview/del',
    aid === 'viewed' ? { viewed: 'true' } : { aid: String(aid) },
  );
}

/** 清空当前账号的稍后再看列表。 */
export function clearToView() {
  return postWithCsrf('/x/v2/history/toview/clear', {});
}

export interface FollowingProfile {
  mid: number;
  uname: string;
  face: string;
  sign: string;
}

/** 获取账号关注列表，关键词为空时查询全部关注。 */
export async function getFollowings(
  mid: number,
  page: number,
  keyword: string,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    vmid: String(mid),
    pn: String(page),
    ps: '50',
  });
  if (keyword) params.set('name', keyword);
  const path = keyword
    ? '/x/relation/followings/search'
    : '/x/relation/followings';
  return request<{ list: FollowingProfile[] | null; total: number }>(
    `${path}?${params}`,
    signal,
  );
}

/** 查询当前账号与 UP 主的关注关系。 */
export async function getUserRelation(mid: number, signal: AbortSignal) {
  return request<{ mid: number; attribute: number }>(
    `/x/relation?fid=${mid}`,
    signal,
  );
}

/** 设置关注关系，服务端确认后返回。 */
export function setUserFollowing(mid: number, following: boolean) {
  return postWithCsrf('/x/relation/modify', {
    fid: String(mid),
    act: following ? '1' : '2',
    re_src: '11',
  });
}

export interface FollowingGroup {
  tagid: number;
  name: string;
  count: number;
}

/** 获取当前账号的关注分组，空结果与空数组等价。 */
export async function getFollowingGroups(signal: AbortSignal) {
  return (
    (await request<FollowingGroup[] | null>(
      '/x/relation/tags',
      signal,
      false,
      true,
    )) ?? []
  );
}

/** 获取指定关注分组的分页成员。 */
export async function getFollowingGroupMembers(
  tagId: number,
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    tagid: String(tagId),
    pn: String(page),
    ps: '20',
  });
  return (
    (await request<FollowingProfile[] | null>(
      `/x/relation/tag?${params}`,
      signal,
      false,
      true,
    )) ?? []
  );
}

/** 点赞或取消点赞评论，服务端确认后返回。 */
export function likeComment(bvid: string, rpid: number, action: 0 | 1) {
  return postWithCsrf('/x/v2/reply/action', {
    oid: String(bvToAv(bvid)),
    type: '1',
    rpid: String(rpid),
    action: String(action),
  });
}

/** 获取 UP 主空间资料。 */
export async function getUploaderInfo(mid: number, signal: AbortSignal) {
  const query = await signedQuery({ mid }, signal);
  return request<{ mid: number; name: string; face: string; sign: string }>(
    `/x/space/wbi/acc/info?${query}`,
    signal,
  );
}

/** 读取 B 站合集详情及内容。 */
export async function getCollection(id: number, signal: AbortSignal, page = 1) {
  const params = new URLSearchParams({
    season_id: String(id),
    ps: '20',
    pn: String(page),
  });
  return request<{
    info: {
      title: string;
      media_count: number;
      cover?: string;
      intro?: string;
      upper?: { name: string; mid?: number };
    };
    medias:
      | {
          bvid: string;
          title: string;
          cover?: string;
          duration?: number;
          upper: { name: string; mid?: number };
        }[]
      | null;
  }>(`/x/space/fav/season/list?${params}`, signal);
}

/** 获取 B 站系列信息，供后续分页使用。 */
export async function getSeriesInfo(id: number, signal: AbortSignal) {
  const data = await request<{
    meta: { name: string; mid: number; total: number; description?: string };
  }>(`/x/series/series?series_id=${id}`, signal);
  return data.meta;
}

/** 分页获取系列投稿。 */
export async function getSeriesPage(
  id: number,
  mid: number,
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams({
    series_id: String(id),
    mid: String(mid),
    ps: '20',
    pn: String(page),
  });
  return request<{
    archives:
      { bvid: string; title: string; pic?: string; duration?: number }[] | null;
    page: { total: number };
  }>(`/x/series/archives?${params}`, signal);
}

/** 按收藏夹原顺序读取全部有效视频，任何分页失败时不返回部分队列。 */
export async function getFavoriteQueue(
  id: number,
  signal: AbortSignal,
  includeUnavailable = false,
): Promise<VideoResult[]> {
  const queue: VideoResult[] = [];
  const seen = new Set<string>();
  const seenMediaIds = new Set<number>();
  let expectedCount: number | undefined;
  let receivedCount = 0;

  for (let page = 1; ; page++) {
    if (signal.aborted) throw new Error('同步已取消');

    const result = await getFavoritePage(id, page, signal);

    if (signal.aborted) throw new Error('同步已取消');

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 外部响应需验证分页标志，避免将缺失字段当作结束。
    if (typeof result.has_more !== 'boolean') throw new Error('收藏夹分页未完整返回，请重试');
    const count = result.info?.media_count;

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 外部响应中的数量仅在为有效整数时参与完整性检查。
    if (page === 1 && typeof count === 'number' && Number.isSafeInteger(count) && count >= 0)
      expectedCount = count;

    if (!Array.isArray(result.medias) && !(result.medias === null && page === 1 && expectedCount === 0 && !result.has_more))
      throw new Error('收藏夹分页未完整返回，请重试');

    const items = result.medias ?? [];
    let newlyReceived = 0;
    for (const item of items) {
      if (Number.isSafeInteger(item.id) && item.id > 0) {
        if (!seenMediaIds.has(item.id)) newlyReceived++;
        seenMediaIds.add(item.id);
      } else newlyReceived++;
    }
    if (items.length && newlyReceived === 0)
      throw new Error('收藏夹分页未完整返回，请重试');
    receivedCount += newlyReceived;

    for (const item of items) {
      if (item.type === 2 && item.bvid &&
          (!/^BV[0-9A-Za-z]+$/.test(item.bvid) ||
            typeof item.title !== 'string' ||
            !Number.isSafeInteger(item.attr)))
        throw new Error('收藏夹包含无效视频数据，请重试');
      if (
        item.type !== 2 ||
        (!includeUnavailable && item.attr !== 0) ||
        !item.bvid ||
        seen.has(item.bvid)
      )
        continue;
      seen.add(item.bvid);
      queue.push({
        bvid: item.bvid,
        title: item.title,
        author: item.upper?.name ?? '',
        ...(item.upper?.mid ? { mid: item.upper.mid } : {}),
        ...(item.attr !== 0 ? { unavailable: true } : {}),
        ...(Number.isSafeInteger(item.page) && item.page! > 0 ? { pageCount: item.page } : {}),
        ...(item.cover ? { pic: item.cover } : {}),
        ...(item.duration !== undefined ? { duration: item.duration } : {}),
      });
    }

    if (!result.has_more) {
      if (expectedCount !== undefined && receivedCount < expectedCount)
        throw new Error('收藏夹分页未完整返回，请重试');

      return queue;
    }

    if (!items.length) throw new Error('收藏夹分页未完整返回，请重试');
  }
}

/** 完整读取合集或系列，避免分页不完整时保存半份歌单。 */
export async function getCollectionQueue(
  id: number,
  type: 'collection' | 'series',
  signal: AbortSignal,
): Promise<VideoResult[]> {
  const all: VideoResult[] = [];
  const seen = new Set<string>();
  let expectedCount: number | undefined;
  const series =
    type === 'series' ? await getSeriesInfo(id, signal) : undefined;

  for (let page = 1; ; page++) {
    if (signal.aborted) throw new Error('同步已取消');

    if (type === 'collection') {
      const data = await getCollection(id, signal, page);

      if (signal.aborted) throw new Error('同步已取消');

      const count = data.info?.media_count;

      if (!Number.isSafeInteger(count) || count < 0 || (expectedCount !== undefined && count !== expectedCount))
        throw new Error('合集内容未完整返回，请重试');

      expectedCount = count;

      if (!Array.isArray(data.medias) && !(data.medias === null && count === 0 && page === 1))
        throw new Error('合集内容未完整返回，请重试');

      const batch = data.medias ?? [];

      if (batch.length !== Math.min(20, count - (page - 1) * 20))
        throw new Error('合集内容未完整返回，请重试');

      for (const item of batch) {
        if (item.bvid && seen.has(item.bvid)) throw new Error('合集内容未完整返回，请重试');

        if (item.bvid) seen.add(item.bvid);
      }

      all.push(
        ...batch.map(item => ({
          bvid: item.bvid,
          title: item.title,
          author: item.upper?.name ?? '',
          mid: item.upper?.mid,
          pic: item.cover,
          duration: item.duration,
        })),
      );

      if (page * 20 >= count) break;
    } else {
      const data = await getSeriesPage(id, series!.mid, page, signal);

      if (signal.aborted) throw new Error('同步已取消');

      const count = data.page?.total;

      if (!Number.isSafeInteger(count) || count < 0 || (expectedCount !== undefined && count !== expectedCount))
        throw new Error('系列内容未完整返回，请重试');

      expectedCount = count;

      if (!Array.isArray(data.archives) && !(data.archives === null && count === 0 && page === 1))
        throw new Error('系列内容未完整返回，请重试');

      const batch = data.archives ?? [];

      if (batch.length !== Math.min(20, count - (page - 1) * 20))
        throw new Error('系列内容未完整返回，请重试');

      for (const item of batch) {
        if (item.bvid && seen.has(item.bvid)) throw new Error('系列内容未完整返回，请重试');

        if (item.bvid) seen.add(item.bvid);
      }

      all.push(
        ...batch.map(item => ({
          bvid: item.bvid,
          title: item.title,
          author: '',
          mid: series!.mid,
          pic: item.pic,
          duration: item.duration,
        })),
      );

      if (page * 20 >= count) break;
    }
  }

  return all.filter(item => !!item.bvid);
}

/** 上报视频分 P 的播放位置，单位为秒。 */
export function reportPlaybackHistory(
  bvid: string,
  cid: number,
  progress: number,
) {
  return postWithCsrf('/x/v2/history/report', {
    aid: String(bvToAv(bvid)),
    cid: String(cid),
    progress: String(Math.floor(progress)),
  });
}
