import { fetch } from 'react-native-nitro-fetch';

/** 限量读取音频数据，避免测速下载完整文件。 */
export async function measureCdnSpeed(url: string, signal: AbortSignal) {
  if (signal.aborted) throw new Error('测速已取消');
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 8000);
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const started = performance.now();
    const response = await fetch(url, {
      stream: true,
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
      headers: {
        Referer: 'https://www.bilibili.com/',
        Range: 'bytes=0-2097151',
        'Cache-Control': 'no-cache',
      },
    });
    const latencyMs = performance.now() - started;
    if (response.status !== 200 && response.status !== 206)
      throw new Error(`HTTP ${response.status}`);
    if (/text\/|json/i.test(response.headers.get('content-type') ?? ''))
      throw new Error('节点未返回音频数据');
    reader = response.body?.getReader();
    if (!reader) throw new Error('无法读取测速数据');
    let received = 0;
    while (received < 2 * 1024 * 1024) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
    }
    if (controller.signal.aborted)
      throw new Error(signal.aborted ? '测速已取消' : '测速超时（8 秒）');
    if (!received) throw new Error('节点返回空数据');
    return {
      latencyMs,
      megabytesPerSecond:
        received /
        1048576 /
        Math.max((performance.now() - started) / 1000, 0.001),
    };
  } catch (error) {
    if (signal.aborted) throw new Error('测速已取消');
    if (controller.signal.aborted) throw new Error('测速超时（8 秒）');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
    controller.abort();
    try {
      await reader?.cancel();
    } catch {
      /* 流可能已经关闭 */
    }
  }
}
