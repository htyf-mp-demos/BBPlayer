import type { LyricCandidate } from './qqmusic';

/** 与原应用相同的酷狗搜索流程；使用 HTTPS 以适配宿主网络策略。 */
export async function searchKugouLyrics(
  keyword: string,
  signal: AbortSignal,
): Promise<LyricCandidate[]> {
  const params = new URLSearchParams({
    api_ver: '1',
    area_code: '1',
    correct: '1',
    pagesize: '20',
    plat: '2',
    tag: '1',
    sver: '5',
    showtype: '10',
    page: '1',
    keyword,
    version: '8990',
  });
  const response = await fetch(
    `https://mobilecdn.kugou.com/api/v3/search/song?${params}`,
    {
      headers: {
        'User-Agent': 'IPhone-8990-searchSong',
        'UNI-UserAgent': 'iOS11.4-Phone8990-1009-0-WiFi',
      },
      signal,
    },
  );
  if (!response.ok) throw new Error(`酷狗搜索失败（HTTP ${response.status}）`);
  const data = (await response.json()) as {
    status?: number;
    data?: {
      info?: {
        hash?: string;
        songname?: string;
        filename?: string;
        singername?: string;
        duration?: number;
      }[];
    };
  };
  if (data.status !== 1) throw new Error('酷狗搜索失败');
  return (data.data?.info ?? [])
    .filter(song => !!song.hash)
    .map(song => ({
      source: 'kugou' as const,
      remoteId: song.hash!,
      title: song.songname || song.filename || '',
      artist: song.singername || '未知歌手',
      duration: song.duration ?? 0,
    }));
}

/** 酷狗返回 Base64 编码的 UTF-8 LRC，避免依赖宿主未提供的全局 atob。 */
export function decodeKugouContent(input: string) {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const content = input.replace(/\s/g, '');
  if (
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      content,
    )
  )
    throw new Error('酷狗歌词编码无效');
  let bytes = '';
  for (let i = 0; i < content.length; i += 4) {
    const value =
      (alphabet.indexOf(content[i]) << 18) |
      (alphabet.indexOf(content[i + 1]) << 12) |
      ((content[i + 2] === '=' ? 0 : alphabet.indexOf(content[i + 2])) << 6) |
      (content[i + 3] === '=' ? 0 : alphabet.indexOf(content[i + 3]));
    bytes += `%${((value >> 16) & 255).toString(16).padStart(2, '0')}`;
    if (content[i + 2] !== '=')
      bytes += `%${((value >> 8) & 255).toString(16).padStart(2, '0')}`;
    if (content[i + 3] !== '=')
      bytes += `%${(value & 255).toString(16).padStart(2, '0')}`;
  }
  return decodeURIComponent(bytes);
}

export async function getKugouLyrics(hash: string, signal: AbortSignal) {
  const search = new URLSearchParams({
    keyword: '%20-%20',
    ver: '1',
    hash,
    client: 'mobi',
    man: 'yes',
  });
  const response = await fetch(`https://krcs.kugou.com/search?${search}`, {
    signal,
  });
  if (!response.ok)
    throw new Error(`酷狗歌词搜索失败（HTTP ${response.status}）`);
  const data = (await response.json()) as {
    candidates?: { id: string; accesskey: string }[];
  };
  const candidate = data.candidates?.[0];
  if (!candidate) throw new Error('酷狗没有找到歌词');
  const params = new URLSearchParams({
    charset: 'utf8',
    accesskey: candidate.accesskey,
    id: String(candidate.id),
    client: 'mobi',
    fmt: 'lrc',
    ver: '1',
  });
  const download = await fetch(`https://lyrics.kugou.com/download?${params}`, {
    signal,
  });
  if (!download.ok)
    throw new Error(`酷狗歌词下载失败（HTTP ${download.status}）`);
  const result = (await download.json()) as { content?: string };
  if (!result.content) throw new Error('酷狗歌词为空');
  const lrc = decodeKugouContent(result.content);
  if (!lrc.trim()) throw new Error('酷狗歌词为空');
  return { lrc, tlyric: '', romalrc: '' };
}
