import md5 from 'md5';
import type { NeteaseCrypto } from './lyrics/netease';
import type { VideoResult } from './bilibili';

export type ExternalSource = 'netease' | 'qq';
export interface ExternalTrack {
  title: string;
  artists: string[];
  album: string;
  duration: number;
  coverUrl?: string;
  translatedTitle?: string;
}
export interface ExternalPlaylist {
  title: string;
  coverUrl?: string;
  author: string;
  trackCount: number;
  tracks: ExternalTrack[];
}

/** 复用原版链接识别规则。 */
export function parseExternalPlaylistInfo(
  text: string,
): { id: string; source: ExternalSource } | null {
  const match = /id=(\d+)/.exec(text);
  if (!match) return null;
  if (text.includes('music.163.com'))
    return { id: match[1], source: 'netease' };
  if (text.includes('.qq.com')) return { id: match[1], source: 'qq' };
  return null;
}

export async function fetchExternalPlaylist(
  source: ExternalSource,
  id: string,
  crypto: NeteaseCrypto,
  signal: AbortSignal,
): Promise<ExternalPlaylist> {
  if (!/^\d+$/.test(id)) throw new Error('请输入有效的数字歌单 ID');
  if (source === 'netease') {
    const path = '/api/v6/playlist/detail';
    const header = {
      osver: '',
      deviceId: '',
      os: 'iphone',
      appver: '9.0.90',
      __csrf: '',
    };
    const text = JSON.stringify({
      s: '0',
      id,
      n: '1000',
      t: '0',
      header,
      e_r: true,
    });
    const digest = md5(`nobody${path}use${text}md5forencrypt`);
    const params = crypto.aesEcb(
      `${path}-36cd479b6b5-${text}-36cd479b6b5-${digest}`,
      'e82ckenh8dichen8',
    );
    const response = await fetch(
      'https://interface3.music.163.com/eapi/v6/playlist/detail',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Referer: 'https://music.163.com',
          'User-Agent': 'NeteaseMusic 9.0.90/5038 (iPhone; iOS 16.2; zh_CN)',
          Cookie: Object.entries(header)
            .map(([key, value]) => `${key}=${value}`)
            .join('; '),
        },
        body: new URLSearchParams({ params }).toString(),
        signal,
      },
    );
    if (!response.ok)
      throw new Error(`网易云歌单获取失败（HTTP ${response.status}）`);
    const data = JSON.parse(
      crypto.decryptEcb(await response.arrayBuffer(), 'e82ckenh8dichen8'),
    ) as {
      code?: number;
      playlist?: {
        name: string;
        coverImgUrl?: string;
        trackCount: number;
        creator?: { nickname?: string };
        tracks?: {
          name: string;
          ar?: { name: string }[];
          al?: { name?: string; picUrl?: string };
          dt?: number;
          tns?: string[];
        }[];
      };
    };
    if (data.code !== 200 || !data.playlist)
      throw new Error('网易云歌单不存在或不可访问');
    const p = data.playlist;
    return {
      title: p.name,
      coverUrl: p.coverImgUrl,
      author: p.creator?.nickname ?? '未知',
      trackCount: p.trackCount,
      tracks: (p.tracks ?? []).map(track => ({
        title: track.name,
        artists: (track.ar ?? []).map(a => a.name),
        album: track.al?.name ?? '',
        duration: (track.dt ?? 0) / 1000,
        coverUrl: track.al?.picUrl?.replace(/^http:/, 'https:'),
        translatedTitle: track.tns?.[0],
      })),
    };
  }
  const query = new URLSearchParams({
    id,
    format: 'json',
    newsong: '1',
    platform: 'jqspaframe.json',
  });
  const response = await fetch(
    `https://c.y.qq.com/v8/fcg-bin/fcg_v8_playlist_cp.fcg?${query}`,
    { headers: { Referer: 'https://y.qq.com/' }, signal },
  );
  if (!response.ok)
    throw new Error(`QQ 音乐歌单获取失败（HTTP ${response.status}）`);
  const data = (await response.json()) as {
    code?: number;
    data?: {
      cdlist?: {
        dissname: string;
        logo?: string;
        nickname?: string;
        songnum: number;
        songlist?: {
          name: string;
          subtitle?: string;
          singer?: { name: string }[];
          album?: { name?: string; mid?: string };
          interval?: number;
        }[];
      }[];
    };
  };
  const p = data.data?.cdlist?.[0];
  if (data.code !== 0 || !p) throw new Error('QQ 音乐歌单不存在或不可访问');
  return {
    title: p.dissname,
    coverUrl: p.logo,
    author: p.nickname ?? '未知',
    trackCount: p.songnum,
    tracks: (p.songlist ?? []).map(track => ({
      title: track.name,
      artists: (track.singer ?? []).map(a => a.name),
      album: track.album?.name ?? '',
      duration: track.interval ?? 0,
      coverUrl: track.album?.mid
        ? `https://y.gtimg.cn/music/photo_new/T002R300x300M000${track.album.mid}.jpg`
        : undefined,
      translatedTitle: track.subtitle,
    })),
  };
}

/** 原版自动匹配：排除指定分区并要求时长差不超过 20 秒。 */
export function bestExternalMatch(
  results: VideoResult[],
  track: ExternalTrack,
) {
  const excluded = new Set(['26', '29', '31', '201', '238']);
  return (
    results.find(video => {
      if (video.typeid && excluded.has(String(video.typeid))) return false;
      const duration =
        typeof video.duration === 'number'
          ? video.duration
          : typeof video.duration === 'string' &&
              /^\d+(?::\d+)*$/.test(video.duration)
            ? video.duration
                .split(':')
                .reduce((total, part) => total * 60 + Number(part), 0)
            : 0;
      return Math.abs(duration - track.duration) <= 20;
    }) ?? null
  );
}
