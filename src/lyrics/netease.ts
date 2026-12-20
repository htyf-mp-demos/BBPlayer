import md5 from 'md5';
import { parseYrc } from '@bbplayer/splash/src/converter/netease.ts';
import type { LyricCandidate } from './qqmusic';

/** 加密实现由宿主注入，协议逻辑可独立验证。 */
export interface NeteaseCrypto {
  randomSecret(): string;
  aesCbc(text: string, key: string): string;
  aesEcb(text: string, key: string): string;
  decryptEcb(data: ArrayBuffer, key: string): string;
}

const modulus = BigInt(
  '0xe0b509f6259df8642dbc35662901477df22677ec152b5ff68ace615bb7b725152b3ab17a876aea8a5aa76d2e417629ec4ee341f56135fccf695280104e0312ecbda92557c93870114af6c9d05c4f7f0c3685b7a46bee255932575cce10b424d813cfe4875d3e82047b97ddef52741d546b8e289dc6935b3ece0462db0a22b8e7',
);
const eapiKey = 'e82ckenh8dichen8';

/** 源版 RSA 无填充：反转的 16 字节密钥左补零后做公钥运算。 */
export function encryptNeteaseSecret(secret: string) {
  let value = BigInt(
    `0x${[...secret]
      .reverse()
      .map(c => c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')}`,
  );
  let exponent = 65537n;
  let result = 1n;
  while (exponent > 0n) {
    if (exponent & 1n) result = (result * value) % modulus;
    value = (value * value) % modulus;
    exponent >>= 1n;
  }
  return result.toString(16).padStart(256, '0');
}

const headers = {
  'Content-Type': 'application/x-www-form-urlencoded',
  Referer: 'https://music.163.com',
  'User-Agent': 'NeteaseMusic 9.0.90/5038 (iPhone; iOS 16.2; zh_CN)',
};

export function createNeteaseProvider(crypto: NeteaseCrypto) {
  return {
    async search(
      keyword: string,
      signal: AbortSignal,
    ): Promise<LyricCandidate[]> {
      const secret = crypto.randomSecret();
      const data = JSON.stringify({
        type: 1,
        limit: 20,
        offset: 0,
        s: keyword,
        csrf_token: '',
      });
      const body = new URLSearchParams({
        params: crypto.aesCbc(crypto.aesCbc(data, '0CoJUm6Qyw8W8jud'), secret),
        encSecKey: encryptNeteaseSecret(secret),
      });
      const response = await fetch(
        'https://music.163.com/weapi/cloudsearch/pc',
        { method: 'POST', headers, body: body.toString(), signal },
      );
      if (!response.ok)
        throw new Error(`网易云搜索失败（HTTP ${response.status}）`);
      const result = (await response.json()) as {
        code?: number;
        result?: {
          songs?: {
            id: number;
            name?: string;
            dt?: number;
            ar?: { name?: string }[];
          }[];
        };
      };
      if (result.code !== 200) throw new Error('网易云搜索失败');
      return (result.result?.songs ?? [])
        .filter(song => Number.isSafeInteger(song.id))
        .map(song => ({
          source: 'netease' as const,
          remoteId: String(song.id),
          title: song.name ?? '',
          artist: song.ar?.[0]?.name ?? '未知歌手',
          duration: (song.dt ?? 0) / 1000,
        }));
    },
    async get(id: string, signal: AbortSignal) {
      const path = '/api/song/lyric/v1';
      const header = {
        osver: '16.3',
        deviceId: '265B59C3-C5DE-4876-8A33-FD52CD5C2960',
        os: 'ios',
        appver: '8.7.01',
        __csrf: '',
      };
      const text = JSON.stringify({
        id: Number(id),
        lv: -1,
        tv: -1,
        rv: -1,
        kv: -1,
        yv: -1,
        os: 'ios',
        ver: 1,
        header,
        e_r: true,
      });
      const digest = md5(`nobody${path}use${text}md5forencrypt`);
      const encrypted = crypto.aesEcb(
        `${path}-36cd479b6b5-${text}-36cd479b6b5-${digest}`,
        eapiKey,
      );
      const response = await fetch(
        'https://interface3.music.163.com/eapi/song/lyric/v1',
        {
          method: 'POST',
          headers: {
            ...headers,
            Cookie: Object.entries(header)
              .map(([key, value]) => `${key}=${value}`)
              .join('; '),
          },
          body: new URLSearchParams({ params: encrypted }).toString(),
          signal,
        },
      );
      if (!response.ok)
        throw new Error(`网易云歌词获取失败（HTTP ${response.status}）`);
      const data = JSON.parse(
        crypto.decryptEcb(await response.arrayBuffer(), eapiKey),
      ) as {
        code?: number;
        lrc?: { lyric?: string };
        tlyric?: { lyric?: string };
        romalrc?: { lyric?: string };
        yrc?: { lyric?: string };
        ytlrc?: { lyric?: string };
        yromalrc?: { lyric?: string };
      };
      if (data.code !== 200) throw new Error('网易云歌词获取失败');
      const hasYrc = !!data.yrc?.lyric;
      const lrc = hasYrc ? data.yrc?.lyric : data.lrc?.lyric;
      if (!lrc?.trim()) throw new Error('该歌曲暂无歌词');
      return {
        lrc: parseYrc(lrc),
        tlyric: parseYrc(
          (hasYrc ? data.ytlrc?.lyric : data.tlyric?.lyric) ?? '',
        ),
        romalrc: parseYrc(
          (hasYrc ? data.yromalrc?.lyric : data.romalrc?.lyric) ?? '',
        ),
      };
    },
  };
}
