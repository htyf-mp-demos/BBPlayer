export interface SourceIdentity { bvid?: string; cid?: number; url?: string; request?: AbortController | null }

/** 在线链接使用较久后失败，先重新解析，避免继续使用可能过期的镜像。 */
export function shouldRefreshFailedSource(url: string, loadedAt: number, now: number): boolean {
  return /^https?:\/\//i.test(url) && now - loadedAt >= 10 * 60 * 1000;
}

/** 宿主播放器按小写协议判断网络地址，不改动路径和签名参数。 */
export function normalizeMediaUri(uri: string): string {
  return uri.replace(/^https?:/i, scheme => scheme.toLowerCase());
}

/** 旧原生播放器卸载后仍可能投递事件，不应写入新曲目的状态。 */
export function isCurrentSource(event: SourceIdentity, current: SourceIdentity): boolean {
  return !!event.bvid && event.cid !== undefined && !!event.url && !!event.request &&
    !event.request.signal.aborted && event.request === current.request &&
    event.bvid === current.bvid && event.cid === current.cid && event.url === current.url;
}
