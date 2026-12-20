export interface CoverImage { data: Uint8Array; mime: 'image/jpeg' | 'image/png'; width: number; height: number; depth: number }

/** 按原版规则从图片中心裁切最大正方形。 */
export function squareCoverCrop(width: number, height: number) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) throw new Error('封面尺寸无效');

  const size = Math.min(width, height);

  return { originX: Math.floor((width - size) / 2), originY: Math.floor((height - size) / 2), width: size, height: size };
}

/** 只接受 Bilibili 图片 CDN，避免向任意地址发送媒体请求头。 */
export function coverUrl(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value.startsWith('//') ? `https:${value}` : value.replace(/^http:/i, 'https:'));
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !/(^|\.)hdslb\.com$/i.test(url.hostname)) return undefined;
    return url.toString();
  } catch { return undefined; }
}

/** 从文件内容识别 JPEG / PNG 和像素尺寸，不依赖响应的 Content-Type。 */
export function parseCover(data: Uint8Array): CoverImage | undefined {
  if (data.length < 26 || data.length > 5 * 1024 * 1024) return undefined;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if ([137,80,78,71,13,10,26,10].every((byte, i) => data[i] === byte) && String.fromCharCode(...data.subarray(12, 16)) === 'IHDR') {
    const width = view.getUint32(16), height = view.getUint32(20);
    const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[data[25]];
    const depth = data[24] * channels;
    return width && height && Number.isFinite(depth) && depth > 0 ? { data, mime: 'image/png', width, height, depth } : undefined;
  }
  if (data[0] !== 0xff || data[1] !== 0xd8) return undefined;
  let position = 2;
  while (position + 4 <= data.length) {
    if (data[position++] !== 0xff) return undefined;
    while (data[position] === 0xff) position++;
    const marker = data[position++];
    if (marker === 0xd9 || marker === 0xda || position + 2 > data.length) return undefined;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = view.getUint16(position);
    if (length < 2 || position + length > data.length) return undefined;
    if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
      if (length < 8) return undefined;
      const height = view.getUint16(position + 3), width = view.getUint16(position + 5);
      const depth = data[position + 2] * data[position + 7];
      return width && height && depth ? { data, mime: 'image/jpeg', width, height, depth } : undefined;
    }
    position += length;
  }
  return undefined;
}
