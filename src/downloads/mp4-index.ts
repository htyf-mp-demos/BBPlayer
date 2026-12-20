/** 修正 tfra 条目中的绝对 moof 文件偏移；不修改时间和轨道索引。 */
export function relocateTfra(box: Uint8Array, insertAt: bigint, delta: bigint): Uint8Array {
  if (box.length < 24 || String.fromCharCode(...box.subarray(4, 8)) !== 'tfra') throw new Error('无效的 tfra');

  const output = new Uint8Array(box);
  const view = new DataView(output.buffer, output.byteOffset, output.byteLength);
  const size = view.getUint32(0);
  const version = view.getUint8(8);

  if (size !== output.length || (version !== 0 && version !== 1) || insertAt < 0n || delta < 0n) throw new Error('不支持的 tfra');

  const lengths = view.getUint32(16);
  const suffix = ((lengths >>> 4) & 3) + ((lengths >>> 2) & 3) + (lengths & 3) + 3;
  const width = version === 1 ? 8 : 4;
  const entrySize = width * 2 + suffix;
  const count = view.getUint32(20);

  if (24 + count * entrySize !== output.length) throw new Error('无效的 tfra 条目');

  for (let i = 0; i < count; i++) {
    const position = 24 + i * entrySize + width;
    const old = version === 1 ? view.getBigUint64(position) : BigInt(view.getUint32(position));
    const value = old >= insertAt ? old + delta : old;
    const max = version === 1 ? 0xffffffffffffffffn : 0xffffffffn;

    if (value > max) throw new Error('tfra 偏移超出范围');

    if (version === 1) view.setBigUint64(position, value);
    else view.setUint32(position, Number(value));
  }

  return output;
}

/** 修正 tfhd 中显式指定的绝对基址；相对 moof 的分片不需要改写。 */
export function relocateTfhd(box: Uint8Array, insertAt: bigint, delta: bigint): Uint8Array {
  if (box.length < 16 || String.fromCharCode(...box.subarray(4, 8)) !== 'tfhd') throw new Error('无效的 tfhd');

  const output = new Uint8Array(box);
  const view = new DataView(output.buffer, output.byteOffset, output.byteLength);
  const flags = view.getUint32(8) & 0xffffff;
  const required = 16 + (flags & 1 ? 8 : 0) + (flags & 2 ? 4 : 0) + (flags & 8 ? 4 : 0) + (flags & 16 ? 4 : 0) + (flags & 32 ? 4 : 0);

  if (view.getUint32(0) !== output.length || view.getUint8(8) !== 0 || (flags & ~0x03003b) !== 0 || required !== output.length || insertAt < 0n || delta < 0n) throw new Error('不支持的 tfhd');

  if (!(flags & 1)) return output;

  const old = view.getBigUint64(16);
  const value = old >= insertAt ? old + delta : old;

  if (value > 0xffffffffffffffffn) throw new Error('tfhd 偏移超出范围');
  view.setBigUint64(16, value);

  return output;
}

/** 修正普通 MP4 的 stco/co64 媒体块绝对偏移。 */
export function relocateChunkOffsets(box: Uint8Array, insertAt: bigint, delta: bigint): Uint8Array {
  if (box.length < 16) throw new Error('无效的媒体块索引');

  const type = String.fromCharCode(...box.subarray(4, 8));
  const width = type === 'stco' ? 4 : type === 'co64' ? 8 : 0;
  const output = new Uint8Array(box);
  const view = new DataView(output.buffer, output.byteOffset, output.byteLength);
  const count = view.getUint32(12);

  if (!width || view.getUint32(0) !== output.length || view.getUint32(8) !== 0 || 16 + count * width !== output.length || insertAt < 0n || delta < 0n) throw new Error('不支持的媒体块索引');

  for (let index = 0; index < count; index++) {
    const position = 16 + index * width;
    const old = width === 8 ? view.getBigUint64(position) : BigInt(view.getUint32(position));
    const value = old >= insertAt ? old + delta : old;

    if (value > (width === 8 ? 0xffffffffffffffffn : 0xffffffffn)) throw new Error('媒体块偏移超出范围');

    if (width === 8) view.setBigUint64(position, value);
    else view.setUint32(position, Number(value));
  }

  return output;
}

/** 遍历标准轨道层级，原位替换 stco/co64；拒绝加密辅助数据偏移。 */
export function relocateMoovChunks(moov: Uint8Array, insertAt: bigint, delta: bigint): Uint8Array {
  if (moov.length < 8) throw new Error('无效的 moov');
  const output = new Uint8Array(moov);
  const view = new DataView(output.buffer, output.byteOffset, output.byteLength);

  if (view.getUint32(0) !== output.length || view.getUint32(4) !== 0x6d6f6f76) throw new Error('无效的 moov');

  const nested = new Map<string, string>([['moov', 'trak'], ['trak', 'mdia'], ['mdia', 'minf'], ['minf', 'stbl']]);

  const visit = (start: number, end: number, parent: string) => {
    let position = start;

    while (position < end) {
      if (end - position < 8) throw new Error('无效的 MP4 索引容器');
      const size = view.getUint32(position);

      if (size < 8 || size > end - position) throw new Error('不支持的 MP4 索引容器');
      const type = String.fromCharCode(...output.subarray(position + 4, position + 8));

      if (type === 'saio' || type === 'iloc') throw new Error('不支持的 MP4 辅助偏移');

      if (parent === 'stbl' && (type === 'stco' || type === 'co64')) {
        output.set(relocateChunkOffsets(output.subarray(position, position + size), insertAt, delta), position);
      } else if (nested.get(parent) === type) visit(position + 8, position + size, type);
      position += size;
    }
  };

  visit(8, output.length, 'moov');

  return output;
}

/** 修正 moof 的绝对基址及 mfra 的分片索引，保持相对偏移不变。 */
export function relocateFragmentIndex(container: Uint8Array, insertAt: bigint, delta: bigint): Uint8Array {
  if (container.length < 8) throw new Error('无效的分片容器');
  const output = new Uint8Array(container);
  const view = new DataView(output.buffer);
  const type = String.fromCharCode(...output.subarray(4, 8));

  if (view.getUint32(0) !== output.length || (type !== 'moof' && type !== 'mfra')) throw new Error('不支持的分片容器');

  const visit = (start: number, end: number, parent: string) => {
    let position = start;

    while (position < end) {
      if (end - position < 8) throw new Error('无效的分片索引');
      const size = view.getUint32(position);

      if (size < 8 || size > end - position) throw new Error('不支持的分片索引');
      const child = String.fromCharCode(...output.subarray(position + 4, position + 8));
      const entry = output.subarray(position, position + size);

      if (child === 'saio' || child === 'iloc') throw new Error('不支持的 MP4 辅助偏移');

      if (parent === 'traf' && child === 'tfhd') output.set(relocateTfhd(entry, insertAt, delta), position);
      else if (parent === 'mfra' && child === 'tfra') output.set(relocateTfra(entry, insertAt, delta), position);
      else if (parent === 'moof' && child === 'traf') visit(position + 8, position + size, child);
      position += size;
    }
  };

  visit(8, output.length, type);

  return output;
}

/** sidx 使用相对偏移；仅当插入点位于索引与首个分片之间时调整。 */
export function relocateSidx(box: Uint8Array, boxPosition: bigint, insertAt: bigint, delta: bigint): Uint8Array {
  if (box.length < 32) throw new Error('无效的 sidx');
  const output = new Uint8Array(box);
  const view = new DataView(output.buffer);
  const version = view.getUint8(8);
  const width = version === 0 ? 4 : version === 1 ? 8 : 0;
  const countAt = width === 4 ? 30 : 38;

  if (!width || view.getUint32(0) !== output.length || view.getUint32(4) !== 0x73696478 || output.length < countAt + 2 || boxPosition < 0n || insertAt < 0n || delta < 0n) throw new Error('不支持的 sidx');
  const count = view.getUint16(countAt);

  if (countAt + 2 + count * 12 !== output.length) throw new Error('无效的 sidx 条目');

  const offsetAt = 20 + width;
  const offset = width === 4 ? BigInt(view.getUint32(offsetAt)) : view.getBigUint64(offsetAt);
  const end = boxPosition + BigInt(output.length);
  const target = end + offset;
  let last = target;

  for (let i = 0; i < count; i++) last += BigInt(view.getUint32(countAt + 2 + i * 12) & 0x7fffffff);

  if ((insertAt > boxPosition && insertAt < end) || (insertAt > target && insertAt < last)) throw new Error('插入位置与分片索引重叠');

  if (insertAt >= end && insertAt <= target) {
    const next = offset + delta;

    if (next > (width === 4 ? 0xffffffffn : 0xffffffffffffffffn)) throw new Error('sidx 偏移超出范围');

    if (width === 4) view.setUint32(offsetAt, Number(next));
    else view.setBigUint64(offsetAt, next);
  }

  return output;
}
