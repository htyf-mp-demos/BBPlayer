import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeMp4Ilst, mp4TagItems, updateMp4Moov } from '../src/downloads/mp4-tags.ts';

const encode = text => Buffer.from(text);
const atom = (type, content = Buffer.alloc(0)) => {
  const result = Buffer.alloc(content.length + 8);
  result.writeUInt32BE(result.length);
  result.write(type, 4, 'ascii');
  content.copy(result, 8);

  return result;
};

void test('M4A 标签编码原文、歌词和图片类型并保留输入', () => {
  const image = new Uint8Array([1, 2, 3]);
  const tags = { title: '歌曲', artist: '作者', album: '专辑', lyrics: '歌词', cover: { mime: 'image/png', data: image, width: 1, height: 1, depth: 24 } };
  const items = mp4TagItems(tags, text => Buffer.from(text));

  assert.deepEqual(items.map(item => Buffer.from(item.subarray(4, 8)).toString('latin1')), ['©nam', '©ART', '©alb', '©lyr', 'covr']);

  for (const item of items) {
    const view = new DataView(item.buffer, item.byteOffset, item.byteLength);
    assert.equal(view.getUint32(0), item.length);
    assert.equal(view.getUint32(8), item.length - 8);
  }

  assert.equal(Buffer.from(items[0].subarray(24)).toString(), '歌曲');
  assert.equal(new DataView(items[4].buffer).getUint32(16), 14);
  assert.deepEqual(image, new Uint8Array([1, 2, 3]));
  assert.equal(mp4TagItems({ ...tags, lyrics: '', cover: undefined }, text => Buffer.from(text)).length, 3);
  assert.equal(new DataView(mp4TagItems({ ...tags, cover: { ...tags.cover, mime: 'image/jpeg' } }, text => Buffer.from(text))[4].buffer).getUint32(16), 13);
});

void test('合并时替换指定字段并保留未提供的歌词、封面和未知字段', () => {
  const old = mp4TagItems({ title: '旧歌名', artist: '旧作者', album: '旧专辑', lyrics: '旧歌词', cover: { data: new Uint8Array([1, 2]), mime: 'image/png', width: 1, height: 1, depth: 24 } }, encode);
  const custom = Buffer.from([0, 0, 0, 12, 116, 101, 115, 116, 1, 2, 3, 4]);
  const existing = mergeMp4Ilst(undefined, [...old, custom]);
  const changed = mp4TagItems({ title: '新歌名', artist: '新作者', album: '新专辑' }, encode);
  const result = Buffer.from(mergeMp4Ilst(existing, changed));

  assert.ok(result.includes(Buffer.from('新歌名')));
  assert.ok(!result.includes(Buffer.from('旧歌名')));
  assert.ok(result.includes(Buffer.from('旧歌词')));
  assert.ok(result.includes(Buffer.from('covr')));
  assert.ok(result.includes(custom));
  assert.throws(() => mergeMp4Ilst(existing.subarray(0, existing.length - 1), changed));
  assert.throws(() => mergeMp4Ilst(undefined, [changed[0], changed[0]]));
});

void test('moov 新建或更新元数据时保留其他容器并拒绝异常结构', () => {
  const track = atom('trak', Buffer.from([1, 2, 3, 4]));
  const source = atom('moov', track);
  const tags = mp4TagItems({ title: '歌曲', artist: '作者', album: '专辑' }, encode);
  const first = updateMp4Moov(source, tags);
  const again = updateMp4Moov(first, mp4TagItems({ title: '新歌', artist: '作者', album: '专辑' }, encode));

  assert.ok(Buffer.from(again).includes(track));
  assert.ok(Buffer.from(again).includes(Buffer.from('新歌')));
  assert.ok(!Buffer.from(again).includes(Buffer.from('歌曲')));
  assert.throws(() => updateMp4Moov(atom('moov', Buffer.concat([atom('udta'), atom('udta')])), tags));
  assert.throws(() => updateMp4Moov(source.subarray(0, source.length - 1), tags));
});
