import {
  bestLyricCandidate,
  getQQLyrics,
  searchQQLyrics,
  type LyricCandidate,
} from './qqmusic.ts';
import { getKugouLyrics, searchKugouLyrics } from './kugou.ts';
import { createNeteaseProvider, type NeteaseCrypto } from './netease.ts';

export type LyricSource = 'auto' | LyricCandidate['source'];
const providers = {
  netease: {
    search: (keyword: string, signal: AbortSignal) =>
      getNetease().search(keyword, signal),
    get: (id: string, signal: AbortSignal) => getNetease().get(id, signal),
  },
  qqmusic: { search: searchQQLyrics, get: getQQLyrics },
  kugou: { search: searchKugouLyrics, get: getKugouLyrics },
};

let netease: ReturnType<typeof createNeteaseProvider> | undefined;
export function configureNeteaseCrypto(crypto: NeteaseCrypto) {
  netease = createNeteaseProvider(crypto);
}
function getNetease() {
  if (!netease) throw new Error('网易云加密模块未初始化');
  return netease;
}

export function getCandidateLyrics(
  candidate: LyricCandidate,
  signal: AbortSignal,
) {
  return providers[candidate.source].get(candidate.remoteId, signal);
}

/** 同时搜索各数据源，逐个呈现结果；仅全部失败时报告错误。 */
export async function searchAllLyrics(
  keyword: string,
  signal: AbortSignal,
  onResults: (results: LyricCandidate[]) => void,
) {
  const results = await Promise.allSettled(
    Object.values(providers).map(async provider => {
      const songs = await provider.search(keyword, signal);
      if (!signal.aborted) onResults(songs);
    }),
  );
  if (!signal.aborted && results.every(result => result.status === 'rejected'))
    throw new Error('歌词搜索失败，请检查网络后重试');
}

/** 自动模式并行匹配，首个成功的来源胜出，失败不会阻止其他来源。 */
export async function getBestLyrics(
  keyword: string,
  duration: number,
  source: LyricSource,
  signal: AbortSignal,
) {
  const choices =
    source === 'auto' ? Object.values(providers) : [providers[source]];
  const controllers = choices.map(() => new AbortController());
  const abortAll = () => controllers.forEach(controller => controller.abort());
  if (signal.aborted) abortAll();
  else signal.addEventListener('abort', abortAll, { once: true });
  try {
    return await Promise.any(
      choices.map(async (provider, index) => {
        const ownSignal = controllers[index].signal;
        const songs = await provider.search(keyword, ownSignal);
        const candidate =
          provider === providers.netease
            ? songs[0]
            : bestLyricCandidate(songs, duration);
        if (!candidate) throw new Error('没有找到匹配的歌词');
        return provider.get(candidate.remoteId, ownSignal);
      }),
    );
  } catch {
    throw new Error('没有找到可用歌词，请手动搜索或检查网络');
  } finally {
    signal.removeEventListener('abort', abortAll);
    abortAll();
  }
}
