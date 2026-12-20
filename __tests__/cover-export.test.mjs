import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverUrl, parseCover, squareCoverCrop } from '../src/downloads/cover.ts';
import { flacMetadataWithTags } from '../src/downloads/flac.ts';

const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/6ZkAAAAASUVORK5CYII=', 'base64'));
const metadata = new Uint8Array(38);
metadata[0] = 0x80;
metadata[3] = 34;

void test('封面按中心裁成最大正方形，拒绝无效尺寸', () => {
  assert.deepEqual(squareCoverCrop(1920, 1080), { originX: 420, originY: 0, width: 1080, height: 1080 });
  assert.deepEqual(squareCoverCrop(801, 1000), { originX: 0, originY: 99, width: 801, height: 801 });
  assert.deepEqual(squareCoverCrop(512, 512), { originX: 0, originY: 0, width: 512, height: 512 });
  assert.throws(() => squareCoverCrop(0, 10), /尺寸无效/);
});

test('封面仅允许 Bilibili 图片域名并按文件内容识别', () => {
  assert.equal(coverUrl('//i0.hdslb.com/a.jpg'), 'https://i0.hdslb.com/a.jpg');
  assert.equal(coverUrl('https://hdslb.com.evil.example/a'), undefined);
  assert.equal(coverUrl('https://user@i0.hdslb.com/a'), undefined);
  const cover = parseCover(png);
  assert.ok(cover);
  assert.deepEqual({ mime: cover.mime, width: cover.width, height: cover.height }, { mime: 'image/png', width: 1, height: 1 });
  assert.equal(parseCover(new Uint8Array(30)), undefined);
});

test('FLAC 写入封面 PICTURE 块并保留音频元信息', () => {
  const cover = parseCover(png);
  assert.ok(cover);
  const result = flacMetadataWithTags(metadata, { title: '歌', artist: '作者', album: '歌', cover }, value => new TextEncoder().encode(value));
  assert.equal(result[38], 6);
  const view = new DataView(result.buffer, result.byteOffset);
  assert.equal(view.getUint32(42), 3);
  assert.equal(view.getUint32(46), 9);
  assert.equal(new TextDecoder().decode(result.subarray(50, 59)), 'image/png');
  assert.deepEqual(result.subarray(83, 83 + png.length), png);
});
