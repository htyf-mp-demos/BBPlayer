import test from 'node:test';
import assert from 'node:assert/strict';
import { writeTaggedMp4 } from '../src/downloads/mp4-write.ts';

const encode = text => Buffer.from(text);
const tags = { title: '歌曲', artist: '作者', album: '专辑' };

const fail = async () => { throw Error('不得操作文件'); };

const atom = (name, payload = Buffer.alloc(0)) => {
  const result = Buffer.alloc(payload.length + 8);
  result.writeUInt32BE(result.length);
  result.write(name, 4, 'ascii');
  payload.copy(result, 8);

  return result;
};

void test('写入独立目标且保留源文件，不支持的容器不写入', async () => {
  const source = Buffer.concat([atom('ftyp'), atom('moov'), atom('mdat', Buffer.from([1, 2, 3]))]);
  const before = Buffer.from(source);
  const output = [];
  const io = { size: source.length, read: async (p, n) => source.subarray(p, p + n), write: async bytes => output.push(Buffer.from(bytes)), append: async bytes => output.push(Buffer.from(bytes)) };

  assert.equal(await writeTaggedMp4(io, new AbortController().signal, tags, encode), true);
  assert.deepEqual(source, before);
  assert.ok(Buffer.concat(output).includes(Buffer.from('歌曲')));
  const unsupported = atom('junk');
  const rejected = { ...io, size: unsupported.length, read: async (p, n) => unsupported.subarray(p, p + n), write: async () => { throw Error('不得写入'); } };

  assert.equal(await writeTaggedMp4(rejected, new AbortController().signal, tags, encode), false);
});

void test('已取消时不读取或写入', async () => {
  const controller = new AbortController();
  controller.abort();

  await assert.rejects(writeTaggedMp4({ size: 8, read: fail, write: fail, append: fail }, controller.signal, tags, encode), /取消/);
});
