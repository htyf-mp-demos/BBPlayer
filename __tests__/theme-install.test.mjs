import test from 'node:test';
import assert from 'node:assert/strict';
import { stageSuitAssets, suitAssetUrls } from '../src/theme/install.ts';

const detail = { item_id: 42, name: '测试', suit_items: { skin: [
  { item_id: 1, name: '主题', properties: { head_bg: 'https://example.invalid/a.png', tail_bg: 'https://example.invalid/a.png', color: '#fff' } },
], card: [{ item_id: 2, name: '头像框', properties: { image: '//example.invalid/frame.png' } }] } };

void test('主题资源去重并保留原版组件素材', () => {
  assert.deepEqual(suitAssetUrls(detail, 'https://example.invalid/cover.png'), [
    'https://example.invalid/cover.png', 'https://example.invalid/a.png', 'https://example.invalid/frame.png',
  ]);
});

void test('安装完成才移动目录，失败和取消会清除临时目录', async () => {
  const calls = [];

  const io = {
    async mkdir(path) { calls.push(['mkdir', path]); },
    async download(url, path) { calls.push(['download', url, path]); },
    async write(path, data) { calls.push(['write', path, JSON.parse(data)]); },
    async move(from, to) { calls.push(['move', from, to]); },
    async remove(path) { calls.push(['remove', path]); },
  };

  const progress = [];
  const result = await stageSuitAssets(io, detail, null, '/tmp/skin', '/skins/skin', new AbortController().signal, (done, total) => progress.push([done, total]));
  assert.deepEqual(progress, [[1, 2], [2, 2]]);
  assert.equal(result['https://example.invalid/a.png'], 'asset-0000');
  assert.equal(calls.at(-1)[0], 'move');
  calls.length = 0;
  io.download = async () => { throw new Error('download failed'); };

  await assert.rejects(stageSuitAssets(io, detail, null, '/tmp/skin', '/skins/skin', new AbortController().signal), /download failed/);
  assert.deepEqual(calls.at(-1), ['remove', '/tmp/skin']);
  assert.equal(calls.some(call => call[0] === 'move'), false);
  const controller = new AbortController();
  calls.length = 0;
  io.download = async () => { controller.abort(); };

  await assert.rejects(stageSuitAssets(io, detail, null, '/tmp/skin', '/skins/skin', controller.signal), /取消/);
  assert.deepEqual(calls.at(-1), ['remove', '/tmp/skin']);
  assert.equal(calls.some(call => call[0] === 'move'), false);
});
