import test from 'node:test';
import assert from 'node:assert/strict';
import { relocateChunkOffsets, relocateFragmentIndex, relocateMoovChunks, relocateSidx, relocateTfhd, relocateTfra } from '../src/downloads/mp4-index.ts';

const atom = (name, payload) => {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(payload.length + 8);
  header.write(name, 4, 4, 'ascii');

  return Buffer.concat([header, payload]);
};

void test('tfra 按插入位置修正 32 位和 64 位分片偏移并保留原始数据', () => {
  for (const version of [0, 1]) {
    const width = version ? 8 : 4;
    const box = new Uint8Array(24 + 2 * (width * 2 + 3));
    const view = new DataView(box.buffer);
    view.setUint32(0, box.length);
    box.set([116, 102, 114, 97], 4);
    view.setUint8(8, version);
    view.setUint32(20, 2);
    const set = (at, value) => version ? view.setBigUint64(at, BigInt(value)) : view.setUint32(at, value);
    const get = (v, at) => version ? v.getBigUint64(at) : BigInt(v.getUint32(at));
    const first = 24 + width;
    const second = first + width * 2 + 3;
    set(first, 100);
    set(second, 500);
    const result = relocateTfra(box, 300n, 99n);
    const updated = new DataView(result.buffer);

    assert.equal(get(updated, first), 100n);
    assert.equal(get(updated, second), 599n);
    assert.equal(get(view, second), 500n);
  }
});

void test('tfra 拒绝截断数据和 32 位偏移溢出', () => {
  const box = new Uint8Array(35);
  const view = new DataView(box.buffer);
  view.setUint32(0, box.length);
  box.set([116, 102, 114, 97], 4);
  view.setUint32(20, 1);
  view.setUint32(28, 0xffffffff);
  assert.throws(() => relocateTfra(box, 0n, 1n), /超出范围/);
  assert.throws(() => relocateTfra(box.subarray(0, 30), 0n, 1n));
});

void test('tfhd 只修正插入位置后的显式基址，保留其余字段', () => {
  const box = new Uint8Array(28);
  const view = new DataView(box.buffer);
  view.setUint32(0, box.length);
  box.set([116, 102, 104, 100], 4);
  view.setUint32(8, 3);
  view.setUint32(12, 1);
  view.setBigUint64(16, 712n);
  view.setUint32(24, 7);
  const moved = new DataView(relocateTfhd(box, 700n, 99n).buffer);

  assert.equal(moved.getBigUint64(16), 811n);
  assert.equal(moved.getUint32(24), 7);
  assert.equal(view.getBigUint64(16), 712n);
  assert.equal(new DataView(relocateTfhd(box, 800n, 99n).buffer).getBigUint64(16), 712n);
  view.setBigUint64(16, 0xffffffffffffffffn);
  assert.throws(() => relocateTfhd(box, 0n, 1n), /超出范围/);
  assert.throws(() => relocateTfhd(box.subarray(0, 20), 0n, 1n));
});

void test('stco 和 co64 仅修正插入位置之后的块偏移并拒绝溢出和截断', () => {
  for (const type of ['stco', 'co64']) {
    const width = type === 'stco' ? 4 : 8;
    const box = new Uint8Array(16 + width * 2);
    const view = new DataView(box.buffer);
    view.setUint32(0, box.length);
    box.set(type === 'stco' ? [115, 116, 99, 111] : [99, 111, 54, 52], 4);
    view.setUint32(12, 2);

    if (width === 4) { view.setUint32(16, 100); view.setUint32(20, 500); }
    else { view.setBigUint64(16, 100n); view.setBigUint64(24, 500n); }

    const moved = new DataView(relocateChunkOffsets(box, 300n, 99n).buffer);

    assert.equal(width === 4 ? BigInt(moved.getUint32(16)) : moved.getBigUint64(16), 100n);
    assert.equal(width === 4 ? BigInt(moved.getUint32(20)) : moved.getBigUint64(24), 599n);
    assert.throws(() => relocateChunkOffsets(box.subarray(0, box.length - 1), 0n, 1n));

    if (width === 4) {
      view.setUint32(20, 0xffffffff);
      assert.throws(() => relocateChunkOffsets(box, 0n, 1n), /超出范围/);
    }
  }
});

void test('递归修正 moov 轨道索引并拒绝不支持的辅助偏移', () => {
  const stco = Buffer.alloc(12);
  stco.writeUInt32BE(1, 4);
  stco.writeUInt32BE(500, 8);
  const wrap = leaf => atom('moov', atom('trak', atom('mdia', atom('minf', atom('stbl', leaf)))));
  const original = wrap(atom('stco', stco));
  const result = Buffer.from(relocateMoovChunks(original, 300n, 99n));
  const offset = result.indexOf('stco') + 12;

  assert.equal(result.readUInt32BE(offset), 599);
  assert.equal(original.readUInt32BE(offset), 500);
  assert.throws(() => relocateMoovChunks(wrap(atom('saio', Buffer.alloc(0))), 0n, 1n), /辅助偏移/);
  assert.throws(() => relocateMoovChunks(original.subarray(0, original.length - 1), 0n, 1n));
});

void test('分片容器修正绝对基址和随机定位索引', () => {
  const tfhd = Buffer.alloc(16);
  tfhd.writeUInt32BE(1, 0);
  tfhd.writeUInt32BE(42, 4);
  tfhd.writeBigUInt64BE(712n, 8);
  const moof = atom('moof', atom('traf', atom('tfhd', tfhd)));
  const shifted = Buffer.from(relocateFragmentIndex(moof, 700n, 99n));
  const at = shifted.indexOf('tfhd') + 12;

  assert.equal(shifted.readBigUInt64BE(at), 811n);
  assert.equal(moof.readBigUInt64BE(at), 712n);
  assert.throws(() => relocateFragmentIndex(atom('moof', atom('traf', atom('saio', Buffer.alloc(0)))), 0n, 1n), /辅助偏移/);
  assert.throws(() => relocateFragmentIndex(moof.subarray(0, moof.length - 1), 0n, 1n));
});

void test('sidx 按索引与目标相对位置修正偏移并拒绝插入分片内部', () => {
  for (const version of [0, 1]) {
    const width = version ? 8 : 4;
    const countAt = version ? 38 : 30;
    const box = Buffer.alloc(countAt + 2 + 12);
    box.writeUInt32BE(box.length);
    box.write('sidx', 4);
    box.writeUInt8(version, 8);
    box.writeUInt16BE(1, countAt);
    box.writeUInt32BE(20, countAt + 2);

    if (width === 4) box.writeUInt32BE(40, 24);
    else box.writeBigUInt64BE(40n, 28);
    const target = 100n + BigInt(box.length) + 40n;
    const read = bytes => width === 4 ? BigInt(Buffer.from(bytes).readUInt32BE(24)) : Buffer.from(bytes).readBigUInt64BE(28);

    assert.equal(read(relocateSidx(box, 100n, 50n, 9n)), 40n);
    assert.equal(read(relocateSidx(box, 100n, target, 9n)), 49n);
    assert.equal(read(relocateSidx(box, 100n, target + 20n, 9n)), 40n);
    assert.throws(() => relocateSidx(box, 100n, target + 1n, 9n), /重叠/);
    assert.throws(() => relocateSidx(box.subarray(0, box.length - 1), 100n, target, 9n));
  }
});
