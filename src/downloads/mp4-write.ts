import type { FlacIO } from './flac';
import { relocateFragmentIndex, relocateMoovChunks, relocateSidx } from './mp4-index.ts';
import { mp4TagItems, updateMp4Moov, type Mp4Tags } from './mp4-tags.ts';

const MAX_BOX = 16 * 1024 * 1024;
const CHUNK = 512 * 1024;

interface TopBox { start: number; size: number; type: string; replacement?: Uint8Array }

/** 写到独立目标文件；不支持的结构返回 false，绝不覆盖原始下载文件。 */
export async function writeTaggedMp4(io: FlacIO, signal: AbortSignal, tags: Mp4Tags, encode: (text: string) => Uint8Array): Promise<boolean> {
  const boxes: TopBox[] = [];
  const allowed = new Set(['ftyp', 'styp', 'free', 'skip', 'wide', 'mdat', 'moov', 'moof', 'mfra', 'sidx', 'emsg', 'prft']);

  const read = async (start: number, size: number) => {
    if (signal.aborted) throw new Error('导出已取消');
    const bytes = await io.read(start, size);

    if (bytes.length !== size) throw new Error('读取 MP4 不完整');

    return bytes;
  };

  let position = 0;

  while (position < io.size) {
    if (io.size - position < 8) return false;
    const header = await read(position, 8);
    const size = new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(0);
    const type = String.fromCharCode(...header.subarray(4, 8));

    if (size < 8 || size > io.size - position || !allowed.has(type)) return false;
    boxes.push({ start: position, size, type });
    position += size;
  }

  const movies = boxes.filter(entry => entry.type === 'moov');
  const movie = movies[0];

  if (movies.length !== 1 || !movie || movie.size > MAX_BOX || boxes.some(entry => entry.type === 'moof' && entry.start < movie.start)) return false;
  const boundary = movie.start + movie.size;
  let updated = updateMp4Moov(await read(movie.start, movie.size), mp4TagItems(tags, encode));

  if (updated.length < movie.size) {
    const padding = Math.max(8, movie.size - updated.length);
    const free = new Uint8Array(padding);
    new DataView(free.buffer).setUint32(0, padding);
    free.set([102, 114, 101, 101], 4);
    const expanded = new Uint8Array(updated.length + padding);
    expanded.set(updated);
    expanded.set(free, updated.length);
    new DataView(expanded.buffer).setUint32(0, expanded.length);
    updated = expanded;
  }

  const delta = BigInt(updated.length - movie.size);
  movie.replacement = relocateMoovChunks(updated, BigInt(boundary), delta);

  for (const entry of boxes) {
    if (!['moof', 'mfra', 'sidx'].includes(entry.type)) continue;

    if (entry.size > MAX_BOX) return false;
    const data = await read(entry.start, entry.size);
    entry.replacement = entry.type === 'sidx'
      ? relocateSidx(data, BigInt(entry.start), BigInt(boundary), delta)
      : relocateFragmentIndex(data, BigInt(boundary), delta);
  }

  let started = false;

  const write = async (bytes: Uint8Array) => {
    if (signal.aborted) throw new Error('导出已取消');

    if (started) await io.append(bytes);
    else { await io.write(bytes); started = true; }
  };

  for (const entry of boxes) {
    if (entry.replacement) await write(entry.replacement);
    else for (let offset = 0; offset < entry.size; offset += CHUNK) await write(await read(entry.start + offset, Math.min(CHUNK, entry.size - offset)));
  }

  return started;
}
