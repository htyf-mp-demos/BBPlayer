type FallbackResult =
  | { status: 'ready'; urls: string[] }
  | { status: 'failed' }
  | { status: 'cancelled' };

/** 本地文件损坏时先恢复正常在线音轨；在线音轨失败后才尝试渐进式视频。 */
export function playbackFallbackKind(urls: string[]): 'online' | 'progressive' {
  return urls.length > 0 && urls.every(url => /^file:\/\//i.test(url))
    ? 'online'
    : 'progressive';
}

/** 请求可能在取消后才返回；取消时不能影响正在播放的下一首。 */
export async function resolveProgressiveFallback(
  signal: AbortSignal,
  attempted: string[],
  fetchUrls: () => Promise<string[]>,
): Promise<FallbackResult> {
  try {
    const urls = await fetchUrls();

    if (signal.aborted) return { status: 'cancelled' };

    const remaining = urls.filter(url => !attempted.includes(url));

    return remaining.length ? { status: 'ready', urls: remaining } : { status: 'failed' };
  } catch {
    return { status: signal.aborted ? 'cancelled' : 'failed' };
  }
}
