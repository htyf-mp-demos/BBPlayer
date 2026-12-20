const noop = () => {};

/** 限制单次取流等待；切歌时取消底层请求，迟到的结果不会影响播放器。 */
export async function withPlaybackTimeout<T>(
  parent: AbortSignal,
  run: (signal: AbortSignal) => Promise<T>,
  timeoutMs = 30000,
  timeoutMessage = '获取音频地址超时，请重试',
): Promise<T> {
  if (parent.aborted) throw new Error('取流已取消');
  const child = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancel = noop;

  const interrupted = new Promise<never>((_, reject) => {
    cancel = () => { reject(new Error('取流已取消')); child.abort(); };

    parent.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => { reject(new Error(timeoutMessage)); child.abort(); }, timeoutMs);
  });

  try {
    return await Promise.race([Promise.resolve().then(() => {
      if (child.signal.aborted) throw new Error('取流已取消');

      return run(child.signal);
    }), interrupted]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    parent.removeEventListener('abort', cancel);
  }
}
