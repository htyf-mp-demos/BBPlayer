/** QQ 音乐歌词搜索，与原版使用相同的搜索和歌词接口。 */
export interface LyricCandidate {
  source: 'netease' | 'qqmusic' | 'kugou';
  remoteId: string;
  title: string;
  artist: string;
  duration: number;
}

export function cleanLyricKeyword(keyword: string) {
  const match = /《(.+?)》|「(.+?)」/.exec(keyword);
  if (match) return match[1] || match[2];
  return keyword.replace(/【.*?】|“.*?”/g, '').trim() || keyword;
}

function decodeEntities(input: string) {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: '\u00a0',
  };
  return input.replace(
    /&(#x[\da-f]+|#\d+|[a-z]+);/gi,
    (entity, key: string) => {
      if (key[0] !== '#') return named[key.toLowerCase()] ?? entity;
      const hex = key[1]?.toLowerCase() === 'x';
      const code = parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code)
        : '\ufffd';
    },
  );
}

export async function searchQQLyrics(
  keyword: string,
  signal: AbortSignal,
): Promise<LyricCandidate[]> {
  const response = await fetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json;charset=utf-8',
      Referer: 'https://y.qq.com/',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/157.0.0.0 Safari/537.36',
    },
    body: JSON.stringify({
      comm: { ct: '19', cv: '1859', uin: '0' },
      req: {
        method: 'DoSearchForQQMusicDesktop',
        module: 'music.search.SearchCgiService',
        param: {
          grp: 1,
          num_per_page: 10,
          page_num: 1,
          query: keyword,
          search_type: 0,
        },
      },
    }),
    signal,
  });
  if (!response.ok)
    throw new Error(`QQ 音乐搜索失败（HTTP ${response.status}）`);
  const data = (await response.json()) as {
    code?: number;
    req?: {
      code?: number;
      data?: {
        body?: {
          song?: {
            list?: {
              mid?: string;
              name?: string;
              interval?: number;
              singer?: { name?: string }[];
            }[];
          };
        };
      };
    };
  };
  if (data.code || data.req?.code) throw new Error('QQ 音乐搜索失败');
  return (data.req?.data?.body?.song?.list ?? [])
    .filter(song => !!song.mid)
    .map(song => ({
      source: 'qqmusic' as const,
      remoteId: song.mid!,
      title: song.name ?? '',
      artist: song.singer?.[0]?.name ?? '未知歌手',
      duration: song.interval ?? 0,
    }));
}

export async function getQQLyrics(id: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    songmid: id,
    g_tk: '5381',
    format: 'json',
    inCharset: 'utf8',
    outCharset: 'utf-8',
    nobase64: '1',
  });
  const response = await fetch(
    `https://i.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?${params}`,
    {
      headers: { Referer: 'https://y.qq.com/' },
      signal,
    },
  );
  if (!response.ok)
    throw new Error(`QQ 音乐歌词获取失败（HTTP ${response.status}）`);
  const data = (await response.json()) as {
    code?: number;
    lyric?: string;
    trans?: string;
  };
  if (data.code || !data.lyric?.trim()) throw new Error('该歌曲暂无歌词');
  return {
    lrc: decodeEntities(data.lyric),
    tlyric: decodeEntities(data.trans ?? ''),
    romalrc: '',
  };
}

/** 原版优先选择前五个结果中时长差不超过三秒的曲目。 */
export function bestLyricCandidate(
  candidates: LyricCandidate[],
  duration: number,
) {
  return (
    (duration > 0 &&
      candidates
        .slice(0, 5)
        .find(song => Math.abs(song.duration - Math.round(duration)) <= 3)) ||
    candidates[0]
  );
}
