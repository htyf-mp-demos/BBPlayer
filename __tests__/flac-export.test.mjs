import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CoverProcessingError, extractFmp4Flac, flacMetadataWithTags, toStandardLrc } from '../src/downloads/flac.ts';
import { exportDownloads } from '../src/downloads/export.ts';

const concat = (...parts) => {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;

  for (const part of parts) { result.set(part, offset); offset += part.length; }

  return result;
};

const box = (type, payload) => {
  const bytes = new Uint8Array(8 + payload.length);
  new DataView(bytes.buffer).setUint32(0, bytes.length);
  bytes.set([...type].map(char => char.charCodeAt(0)), 4);
  bytes.set(payload, 8);

  return bytes;
};

const metadata = concat(new Uint8Array([0x80, 0, 0, 34]), new Uint8Array(34).fill(9));
const child = box('dfLa', concat(new Uint8Array(4), metadata));
const entry = box('fLaC', concat(new Uint8Array(28), child));
const stsd = box('stsd', concat(new Uint8Array(8), entry));
const trak = box('trak', box('mdia', box('minf', box('stbl', stsd))));
const frame = new Uint8Array([0xff, 0xf8, 1, 2, 3]);

function fixture(data) {
  let output = new Uint8Array();

  return {
    size: data.length,
    read: async (position, length) => data.slice(position, position + length),
    write: async bytes => { output = bytes.slice(); },
    append: async bytes => { output = concat(output, bytes); },
    output: () => output,
  };
}

void test('单音轨分片 MP4 无损提取 FLAC 元数据及全部音频分片', async () => {
  const io = fixture(concat(box('moov', trak), box('mdat', frame), box('mdat', new Uint8Array([4, 5]))));
  assert.equal(await extractFmp4Flac(io, new AbortController().signal), true);
  assert.deepEqual(io.output(), concat(new Uint8Array([0x66, 0x4c, 0x61, 0x43]), metadata, frame, new Uint8Array([4, 5])));
});

void test('显式裁剪失败会报错，普通封面获取失败仍可无封面导出', async () => {
  const data = concat(box('moov', trak), box('mdat', frame));
  const tags = { values: { title: '歌', artist: '作者', album: '专辑' }, encode: value => new TextEncoder().encode(value) };
  const failure = fixture(data);

  await assert.rejects(extractFmp4Flac(failure, new AbortController().signal, { ...tags, cover: async () => { throw new CoverProcessingError(); } }), /封面裁剪失败/);
  assert.equal(failure.output().length, 0);
  assert.equal(await extractFmp4Flac(fixture(data), new AbortController().signal, { ...tags, cover: async () => { throw new Error('封面不可用'); } }), true);
});

void test('非 FLAC、多音轨和无效帧不生成 FLAC 文件', async () => {
  for (const data of [box('ftyp', new Uint8Array(4)), concat(box('moov', concat(trak, trak)), box('mdat', frame)), concat(box('moov', trak), box('mdat', new Uint8Array([1, 2])))]) {
    const io = fixture(data);
    assert.equal(await extractFmp4Flac(io, new AbortController().signal), false);
    assert.equal(io.output().length, 0);
  }
});

void test('取消导出停止提取，FLAC 使用正确扩展名', async () => {
  const io = fixture(concat(box('moov', trak), box('mdat', frame)));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(extractFmp4Flac(io, controller.signal), /取消/);
  const task = { id: 'BV123_1', video: { bvid: 'BV123', title: '歌', author: 'A' }, part: { cid: 1, page: 1, part: '一' } };
  let saved;
  const result = await exportDownloads([task], { prepare: async () => '/tmp/audio.flac', save: async (_path, name) => { saved = name; }, cleanup: async () => {}, isCanceled: () => false }, new AbortController().signal, () => {});
  assert.match(saved, /\.flac$/);
  assert.equal(result.succeeded, 1);
});

void test('大音频以固定大小分块读取，避免一次装入内存', async () => {
  const largeFrame = new Uint8Array(1_300_000);
  largeFrame.set([0xff, 0xf8]);
  const io = fixture(concat(box('moov', trak), box('mdat', largeFrame)));
  const lengths = [];
  const read = io.read;
  io.read = async (position, length) => { lengths.push(length);

 return read(position, length); };

  assert.equal(await extractFmp4Flac(io, new AbortController().signal), true);
  assert.ok(Math.max(...lengths) <= 512 * 1024);
  assert.equal(io.output().length, 4 + metadata.length + largeFrame.length);
});

void test('FLAC 标签使用 UTF-8，保留音频 STREAMINFO，损坏数据安全回退', () => {
  const original = metadata.slice();
  const tagged = flacMetadataWithTags(metadata, { title: '歌曲', artist: '作者', album: '歌曲' }, value => new TextEncoder().encode(value));
  assert.equal(tagged[0] & 0x80, 0);
  assert.equal(tagged[38], 0x84);
  assert.match(new TextDecoder().decode(tagged.subarray(42)), /TITLE=歌曲/);
  assert.match(new TextDecoder().decode(tagged.subarray(42)), /ARTIST=作者/);
  assert.deepEqual(metadata, original);
  const damaged = metadata.slice(0, -1);
  assert.equal(flacMetadataWithTags(damaged, { title: 'x', artist: 'y', album: 'z' }, value => new TextEncoder().encode(value)), damaged);
});

void test('替换已有注释时保留其他元数据块', () => {
  const stream = metadata.slice();
  stream[0] = 0;
  const oldComment = new Uint8Array([4, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0]);
  const picture = new Uint8Array([0x86, 0, 0, 2, 7, 8]);
  const tagged = flacMetadataWithTags(concat(stream, oldComment, picture), { title: '新', artist: 'A', album: 'B' }, value => new TextEncoder().encode(value));
  assert.deepEqual(tagged.slice(38, 44), new Uint8Array([6, 0, 0, 2, 7, 8]));
  assert.equal(tagged[44], 0x84);
  assert.match(new TextDecoder().decode(tagged.slice(48)), /TITLE=新/);
});

void test('更新注释保留其他字段和已有歌词，损坏注释不破坏元数据', () => {
  const encode = value => new TextEncoder().encode(value);
  const existing = flacMetadataWithTags(metadata, { title: '原曲', artist: '原作者', album: '原专辑', lyrics: '原歌词' }, encode);
  const updated = flacMetadataWithTags(existing, { title: '新曲', artist: '新作者', album: '新专辑' }, encode);
  const text = new TextDecoder().decode(updated);
  assert.ok(text.includes('LYRICS=原歌词'));
  assert.ok(text.includes('TITLE=新曲'));
  assert.ok(!text.includes('TITLE=原曲'));
  const broken = existing.slice();
  broken[42] = 255;
  assert.equal(flacMetadataWithTags(broken, { title: '新', artist: '新', album: '新' }, encode), broken);
});

void test('可选歌词以 UTF-8 写入 FLAC，转换保留重复行时间及元数据', () => {
  const input = '[ti:歌]\r\n[00:01.00][00:02.00]你<00:01.20>好[00:01.40]呀\r\n纯文本<00:03.00>';
  const converted = toStandardLrc(input);
  assert.equal(converted, '[ti:歌]\n[00:01.00][00:02.00]你好呀\n纯文本');
  const tagged = flacMetadataWithTags(metadata, { title: '歌', artist: '作者', album: '歌', lyrics: converted }, value => new TextEncoder().encode(value));
  assert.ok(new TextDecoder().decode(tagged).includes(`LYRICS=${converted}`));
  const without = flacMetadataWithTags(metadata, { title: '歌', artist: '作者', album: '歌' }, value => new TextEncoder().encode(value));
  assert.ok(!new TextDecoder().decode(without).includes('LYRICS='));
});
