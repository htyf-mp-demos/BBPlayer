import type { CoverImage } from './cover';

export interface Mp4Tags { title: string; artist: string; album: string; lyrics?: string; cover?: CoverImage }

function box(type: number[], ...parts: Uint8Array[]): Uint8Array {
  const size = 8 + parts.reduce((total, part) => total + part.length, 0);

  if (type.length !== 4 || size > 0xffffffff) throw new Error('MP4 标签过大');

  const bytes = new Uint8Array(size);
  new DataView(bytes.buffer).setUint32(0, size);
  bytes.set(type, 4);
  let offset = 8;

  for (const part of parts) { bytes.set(part, offset); offset += part.length; }

  return bytes;
}

function item(type: number[], kind: number, payload: Uint8Array) {
  const header = new Uint8Array(8);
  new DataView(header.buffer).setUint32(0, kind);

  return box(type, box([100, 97, 116, 97], header, payload));
}

/** 构建 iTunes ilst 标签项，供保留已有未知字段的合并器使用。 */
export function mp4TagItems(tags: Mp4Tags, encode: (text: string) => Uint8Array): Uint8Array[] {
  const items = [
    item([169, 110, 97, 109], 1, encode(tags.title)),
    item([169, 65, 82, 84], 1, encode(tags.artist)),
    item([169, 97, 108, 98], 1, encode(tags.album)),
  ];

  if (tags.lyrics) items.push(item([169, 108, 121, 114], 1, encode(tags.lyrics)));

  if (tags.cover) items.push(item([99, 111, 118, 114], tags.cover.mime === 'image/png' ? 14 : 13, tags.cover.data));

  return items;
}

/** 只替换提供的新标签，保留其他标签及未提供的新歌词、封面。 */
export function mergeMp4Ilst(existing: Uint8Array | undefined, replacements: Uint8Array[]): Uint8Array {
  const keys = new Set<number>();

  for (const entry of replacements) {
    if (entry.length < 8) throw new Error('无效的 MP4 标签项');
    const view = new DataView(entry.buffer, entry.byteOffset, entry.byteLength);

    if (view.getUint32(0) !== entry.length || keys.has(view.getUint32(4))) throw new Error('无效的 MP4 标签项');
    keys.add(view.getUint32(4));
  }

  const preserved: Uint8Array[] = [];

  if (existing) {
    if (existing.length < 8) throw new Error('无效的 ilst');
    const view = new DataView(existing.buffer, existing.byteOffset, existing.byteLength);

    if (view.getUint32(0) !== existing.length || view.getUint32(4) !== 0x696c7374) throw new Error('无效的 ilst');
    let position = 8;

    while (position < existing.length) {
      if (existing.length - position < 8) throw new Error('无效的 ilst 标签项');
      const size = view.getUint32(position);

      if (size < 8 || size > existing.length - position) throw new Error('无效的 ilst 标签项');

      if (!keys.has(view.getUint32(position + 4))) preserved.push(existing.subarray(position, position + size));
      position += size;
    }
  }

  return box([105, 108, 115, 116], ...preserved, ...replacements);
}

function children(parent: Uint8Array, start: number): Uint8Array[] {
  const view = new DataView(parent.buffer, parent.byteOffset, parent.byteLength);
  const result: Uint8Array[] = [];
  let position = start;

  while (position < parent.length) {
    if (parent.length - position < 8) throw new Error('无效的 MP4 容器');
    const size = view.getUint32(position);

    if (size < 8 || size > parent.length - position) throw new Error('不支持的 MP4 容器');
    result.push(parent.subarray(position, position + size));
    position += size;
  }

  return result;
}

function typeOf(entry: Uint8Array): number {
  return new DataView(entry.buffer, entry.byteOffset, entry.byteLength).getUint32(4);
}

function replaceOne(entries: Uint8Array[], type: number, update: (old?: Uint8Array) => Uint8Array): Uint8Array[] {
  const matching = entries.filter(entry => typeOf(entry) === type);

  if (matching.length > 1) throw new Error('存在多个 MP4 元数据容器');
  const replacement = update(matching[0]);

  return matching.length ? entries.map(entry => typeOf(entry) === type ? replacement : entry) : [...entries, replacement];
}

/** 更新标准 moov/udta/meta/ilst，不丢弃其他 atom；偏移调整由调用方完成。 */
export function updateMp4Moov(moov: Uint8Array, replacements: Uint8Array[]): Uint8Array {
  if (moov.length < 8) throw new Error('无效的 moov');
  const view = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);

  if (view.getUint32(0) !== moov.length || view.getUint32(4) !== 0x6d6f6f76) throw new Error('无效的 moov');
  const root = children(moov, 8);

  if (root.some(entry => typeOf(entry) === 0x6d657461)) throw new Error('不支持顶层元数据');

  const updated = replaceOne(root, 0x75647461, udta => {
    const userdata = udta ? children(udta, 8) : [];

    const next = replaceOne(userdata, 0x6d657461, meta => {
      if (meta && (meta.length < 12 || new DataView(meta.buffer, meta.byteOffset, meta.byteLength).getUint32(8) !== 0)) throw new Error('不支持的 meta');
      const fields = meta ? children(meta, 12) : [];
      const handlers = fields.filter(entry => typeOf(entry) === 0x68646c72);

      if (handlers.length > 1 || (handlers[0] && (handlers[0].length < 20 || new DataView(handlers[0].buffer, handlers[0].byteOffset, handlers[0].byteLength).getUint32(16) !== 0x6d646972))) throw new Error('不支持的元数据类型');
      const header = handlers.length ? [] : [box([104, 100, 108, 114], new Uint8Array(8), new Uint8Array([109, 100, 105, 114]), new Uint8Array(12))];
      const merged = replaceOne(fields, 0x696c7374, ilst => mergeMp4Ilst(ilst, replacements));

      return box([109, 101, 116, 97], new Uint8Array(4), ...header, ...merged);
    });

    return box([117, 100, 116, 97], ...next);
  });

  return box([109, 111, 111, 118], ...updated);
}
