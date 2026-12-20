/** 本地缓存检查失败不能阻止在线播放；离线播放始终不请求网络。 */
export async function resolveInitialPlayback(
  signal: AbortSignal,
  offlineOnly: boolean,
  readLocal: () => Promise<string | undefined>,
  fetchOnline: () => Promise<string[]>,
): Promise<string[]> {
  let local: string | undefined;

  try {
    local = await readLocal();
  } catch {
    // 在线模式继续取流；离线模式在下方统一提示。
  }

  if (signal.aborted) return [];

  if (local) return [local];

  if (offlineOnly) throw new Error('本地音频文件不可用，请重新下载');

  return fetchOnline();
}
