import type { CoverImage } from './cover';

/** 分片 MP4 的单轨 FLAC 原样导出；不解码或重新编码。 */
interface Box { type: string; payload: number; end: number }

export interface FlacIO {
  size: number;
  read(position: number, length: number): Promise<Uint8Array>;
  write(data: Uint8Array): Promise<void>;
  append(data: Uint8Array): Promise<void>;
}

const MAX_MOOV = 16 * 1024 * 1024;
const CHUNK = 512 * 1024;

export interface FlacTags { title: string; artist: string; album: string; lyrics?: string; cover?: CoverImage }

/** 用户明确要求的封面处理失败时，不能静默导出缺失封面的文件。 */
export class CoverProcessingError extends Error {
  constructor() { super('封面裁剪失败，请重试或关闭裁剪'); }
}

/** 与原版 SplConverter 一致，保留行首时间戳及元数据。 */
export function toStandardLrc(spl: string): string {
  return spl.split(/\r\n|\n|\r/).map(line => {
    const leading = /^(?:\[\d{1,3}:\d{1,2}\.\d{1,6}\])+/.exec(line)?.[0];

    if (!leading) return line.replace(/<\d{1,3}:\d{1,2}\.\d{1,6}>/g, '');

    return leading + line.slice(leading.length).replace(/(?:\[\d{1,3}:\d{1,2}\.\d{1,6}\])|(?:<\d{1,3}:\d{1,2}\.\d{1,6}>)/g, '');
  }).join('\n');
}

/** 替换 Vorbis 注释，同时保留 STREAMINFO 和其他元数据块。 */
export function flacMetadataWithTags(metadata: Uint8Array, tags: FlacTags, encode: (text: string) => Uint8Array): Uint8Array {
  const blocks: Uint8Array[] = [];
  const preservedFields: Uint8Array[] = [];
  let originalVendor: Uint8Array | undefined;
  let position = 0;
  let complete = false;

  while (position + 4 <= metadata.length) {
    const type = metadata[position] & 0x7f;
    const length = (metadata[position + 1] << 16) | (metadata[position + 2] << 8) | metadata[position + 3];
    const end = position + 4 + length;

    if (end > metadata.length || (!blocks.length && (type !== 0 || length !== 34))) return metadata;

    if (type !== 4) {
      const frontCover = type === 6 && length >= 4 && new DataView(metadata.buffer, metadata.byteOffset + position + 4, length).getUint32(0) === 3;
      if (!frontCover || !tags.cover) blocks.push(metadata.slice(position, end));
    }
    else {
      // 不覆盖 TagLib 原本会保留的其他 Vorbis 字段；遇到损坏的注释则保留原始元数据。
      const data = metadata.subarray(position + 4, end);
      const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
      let offset = 0;
      const readString = (): Uint8Array | undefined => {
        if (offset + 4 > data.length) return undefined;
        const size = view.getUint32(offset, true);
        offset += 4;
        if (size > data.length - offset) return undefined;
        const value = data.slice(offset, offset + size);
        offset += size;
        return value;
      };
      const vendor = readString();
      if (!vendor || offset + 4 > data.length) return metadata;
      originalVendor ??= vendor;
      const count = view.getUint32(offset, true);
      offset += 4;
      if (count > Math.floor((data.length - offset) / 4)) return metadata;
      for (let i = 0; i < count; i++) {
        const field = readString();
        if (!field) return metadata;
        const equals = field.indexOf(61);
        const key = equals < 0 ? '' : String.fromCharCode(...field.subarray(0, Math.min(equals, 32))).toUpperCase();
        if (key !== 'TITLE' && key !== 'ARTIST' && key !== 'ALBUM' && !(tags.lyrics && key === 'LYRICS')) preservedFields.push(field);
      }
      if (offset !== data.length) return metadata;
    }
    complete = (metadata[position] & 0x80) !== 0;
    position = end;

    if (complete) break;
  }

  if (!complete || position !== metadata.length || !blocks.length) return metadata;
  if (tags.cover) {
    const { data, mime, width, height, depth } = tags.cover;
    const mimeBytes = encode(mime);
    const size = 32 + mimeBytes.length + data.length;
    if (size > 0xffffff) return metadata;
    const picture = new Uint8Array(size + 4);
    picture.set([6, size >>> 16, size >>> 8, size], 0);
    const view = new DataView(picture.buffer);
    let cursor = 4;
    const integer = (value: number) => { view.setUint32(cursor, value); cursor += 4; };
    integer(3); integer(mimeBytes.length); picture.set(mimeBytes, cursor); cursor += mimeBytes.length;
    integer(0); integer(width); integer(height); integer(depth); integer(0); integer(data.length);
    picture.set(data, cursor);
    blocks.push(picture);
  }
  const vendor = originalVendor ?? encode('BBPlayer');
  const fields = [...preservedFields, ...[`TITLE=${tags.title}`, `ARTIST=${tags.artist}`, `ALBUM=${tags.album}`, ...(tags.lyrics ? [`LYRICS=${tags.lyrics}`] : [])].map(encode)];
  const payloadLength = 8 + vendor.length + fields.reduce((sum, field) => sum + 4 + field.length, 0);

  if (payloadLength > 0xffffff) return metadata;
  const comment = new Uint8Array(4 + payloadLength);
  comment[0] = 0x84;
  comment[1] = payloadLength >>> 16;
  comment[2] = payloadLength >>> 8;
  comment[3] = payloadLength;
  const view = new DataView(comment.buffer);
  let offset = 4;
  view.setUint32(offset, vendor.length, true); offset += 4;
  comment.set(vendor, offset); offset += vendor.length;
  view.setUint32(offset, fields.length, true); offset += 4;

  for (const field of fields) {
    view.setUint32(offset, field.length, true); offset += 4;
    comment.set(field, offset); offset += field.length;
  }

  const result = new Uint8Array(blocks.reduce((sum, block) => sum + block.length, 0) + comment.length);
  offset = 0;

  for (const block of blocks) {
    block[0] &= 0x7f;
    result.set(block, offset); offset += block.length;
  }

  result.set(comment, offset);

  return result;
}

function parseHeader(bytes: Uint8Array, position: number, end: number): Box {
  if (bytes.length < 8) throw new Error('MP4 盒结构损坏');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let size = view.getUint32(0);
  const type = String.fromCharCode(...bytes.subarray(4, 8));
  let header = 8;

  if (size === 1) {
    if (bytes.length < 16) throw new Error('MP4 扩展盒结构损坏');
    size = view.getUint32(8) * 0x100000000 + view.getUint32(12);
    header = 16;
  } else if (size === 0) size = end - position;

  if (!Number.isSafeInteger(size) || size < header || size > end - position) throw new Error('MP4 盒长度无效');

  return { type, payload: position + header, end: position + size };
}

function childBoxes(data: Uint8Array, start: number, end: number): Box[] {
  const boxes: Box[] = [];

  for (let position = start; position + 8 <= end;) {
    const box = parseHeader(data.subarray(position, Math.min(position + 16, end)), position, end);
    boxes.push(box);
    position = box.end;
  }

  return boxes;
}

export async function extractFmp4Flac(io: FlacIO, signal: AbortSignal, tags?: { values: FlacTags; encode: (text: string) => Uint8Array; cover?: () => Promise<CoverImage | undefined> }): Promise<boolean> {
  if (!Number.isSafeInteger(io.size) || io.size < 8) return false;
  const top: Box[] = [];

  for (let position = 0; position + 8 <= io.size;) {
    if (signal.aborted) throw new Error('导出已取消');
    const box = parseHeader(await io.read(position, Math.min(16, io.size - position)), position, io.size);
    top.push(box);
    position = box.end;
  }

  const moov = top.find(box => box.type === 'moov');
  const mdats = top.filter(box => box.type === 'mdat');

  if (!moov || !mdats.length || moov.end - moov.payload > MAX_MOOV) return false;
  const data = await io.read(moov.payload, moov.end - moov.payload);

  if (data.length !== moov.end - moov.payload) throw new Error('MP4 数据不完整');
  const traks = childBoxes(data, 0, data.length).filter(box => box.type === 'trak');

  if (traks.length !== 1) return false;
  let parent: Box | undefined = traks[0];

  for (const type of ['mdia', 'minf', 'stbl', 'stsd']) {
    parent = childBoxes(data, parent.payload, parent.end).find(box => box.type === type);

    if (!parent) return false;
  }

  const entry = childBoxes(data, parent.payload + 8, parent.end).find(box => box.type === 'fLaC');

  if (!entry) return false;
  const dfLa = childBoxes(data, entry.payload + 28, entry.end).find(box => box.type === 'dfLa');

  if (!dfLa) return false;
  const metadata = data.subarray(dfLa.payload + 4, dfLa.end);

  if (metadata.length < 38 || (metadata[0] & 0x7f) !== 0 || metadata[1] !== 0 || metadata[2] !== 0 || metadata[3] !== 34) return false;
  const first = mdats[0];

  if (first.end - first.payload < 2) return false;
  const sync = await io.read(first.payload, 2);

  if (sync.length !== 2 || (((sync[0] << 8) | sync[1]) & 0xfffe) !== 0xfff8) return false;

  if (signal.aborted) throw new Error('导出已取消');
  let outputMetadata = metadata;

  if (tags) {
    try {
      const cover = await tags.cover?.().catch(error => {
        if (error instanceof CoverProcessingError) throw error;

        return undefined;
      });

      if (signal.aborted) throw new Error('导出已取消');
      outputMetadata = flacMetadataWithTags(metadata, { ...tags.values, cover }, tags.encode);
    } catch (error) {
      if (signal.aborted) throw new Error('导出已取消', { cause: error });

      if (error instanceof CoverProcessingError) throw error;
      /* 保留原始元数据，继续无损导出。 */
    }
  }

  const header = new Uint8Array(4 + outputMetadata.length);
  header.set([0x66, 0x4c, 0x61, 0x43]);
  header.set(outputMetadata, 4);
  await io.write(header);

  for (const mdat of mdats) {
    for (let position = mdat.payload; position < mdat.end;) {
      if (signal.aborted) throw new Error('导出已取消');
      const size = Math.min(CHUNK, mdat.end - position);
      const chunk = await io.read(position, size);

      if (chunk.length !== size) throw new Error('音频数据不完整');
      await io.append(chunk);
      position += size;
    }
  }

  return true;
}
