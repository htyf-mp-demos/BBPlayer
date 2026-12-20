import test from 'node:test';
import assert from 'node:assert/strict';
import { applyTrackMetadata, metadataForPartSwitch, metadataKey, parseTrackMetadata, queueTrackCid } from '../src/track-metadata.ts';

void test('分 P 与未解析视频使用不同的歌曲信息键', () => {
  assert.notEqual(metadataKey('BV123', 12), metadataKey('BV123', 13));
  assert.notEqual(metadataKey('BV123', 12), metadataKey('BV123'));
  assert.equal(queueTrackCid({ bvid: 'BV123', title: 'x', author: 'y', cid: 12, queueCid: 13 }), 13);
  assert.throws(() => metadataKey('BV../', 12));
  assert.throws(() => metadataKey('BV123', 0));
});

void test('歌曲信息只覆盖标题和封面，损坏的保存数据被忽略', () => {
  const edit = parseTrackMetadata('{"title":" 新标题 ","cover":" "}');
  assert.deepEqual(edit, { title: '新标题', cover: null });
  const track = { bvid: 'BV123', title: '原名', author: '作者', cid: 12, pic: 'old', offline: true };
  assert.deepEqual(applyTrackMetadata(track, edit), { ...track, title: '新标题', pic: undefined });
  assert.equal(parseTrackMetadata('{"title":" ","cover":null}'), null);
  assert.equal(parseTrackMetadata('{"title":"x","cover":3}'), null);
  assert.equal(parseTrackMetadata('{broken'), null);
});

void test('从已编辑分 P 切换到未编辑分 P 时恢复原始信息', () => {
  const original = { title: '原始标题', cover: '原封面' };
  const first = { title: 'P1 新标题', cover: null, source: original };
  const second = { title: 'P2 新标题', cover: 'P2 封面', source: original };
  assert.deepEqual(metadataForPartSwitch(first, first, null), original);
  assert.deepEqual(metadataForPartSwitch(first, first, second), second);
  const unrelated = { title: '另一首的原始标题', cover: null };
  assert.deepEqual(metadataForPartSwitch(unrelated, first, null), unrelated);
  assert.deepEqual(parseTrackMetadata(JSON.stringify(first)), first);
});
