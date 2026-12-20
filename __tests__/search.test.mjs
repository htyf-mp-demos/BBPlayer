import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avToBv, b23Url, videoIdFromText } from '../src/search.ts';

test('识别 AV、BV 和分享文字中的视频链接', () => {
  assert.equal(avToBv(170001n), 'BV17x411w7KC');
  assert.equal(videoIdFromText('视频 av170001'), 'BV17x411w7KC');
  assert.equal(
    videoIdFromText('https://www.bilibili.com/video/bv17x411w7KC'),
    'BV17x411w7KC',
  );
  assert.equal(videoIdFromText('关键词'), null);
  assert.throws(() => videoIdFromText('av0'), /无效/);
});
test('仅识别 b23.tv 域名的短链', () => {
  assert.equal(b23Url('分享 https://b23.tv/abc。'), 'https://b23.tv/abc');
  assert.equal(b23Url('https://b23.tv.example.com/abc'), null);
});

test('识别空间链接并保留合集和收藏夹链接的独立路由', async () => {
  const { uploaderIdFromText } = await import('../src/search.ts');
  assert.equal(uploaderIdFromText('https://space.bilibili.com/12345'), 12345);
  assert.equal(
    uploaderIdFromText('分享 https://m.bilibili.com/space/12345。'),
    12345,
  );
  assert.equal(
    uploaderIdFromText('https://space.bilibili.com/12345/lists/99'),
    null,
  );
  assert.equal(
    uploaderIdFromText('https://space.bilibili.com/12345?fid=99'),
    null,
  );
  assert.equal(
    uploaderIdFromText('https://space.bilibili.com.example.com/12345'),
    null,
  );
  assert.throws(
    () => uploaderIdFromText('https://space.bilibili.com/0'),
    /无效/,
  );
});

test('识别收藏夹链接，同时保留合集链接的独立类型', async () => {
  const { favoriteIdFromText } = await import('../src/search.ts');
  assert.equal(
    favoriteIdFromText(
      'https://space.bilibili.com/123/favlist?fid=456&ctype=11',
    ),
    456,
  );
  assert.equal(
    favoriteIdFromText('https://space.bilibili.com/123/favlist?fid=456'),
    456,
  );
  assert.equal(
    favoriteIdFromText(
      'https://space.bilibili.com/123/favlist?fid=456&ctype=21',
    ),
    null,
  );
  assert.equal(
    favoriteIdFromText('https://bilibili.com.example.org/?fid=456'),
    null,
  );
  assert.throws(
    () => favoriteIdFromText('https://space.bilibili.com/1?fid=0'),
    /无效/,
  );
});

test('合集与系列链接各自解析为对应类型', async () => {
  const { collectionFromText } = await import('../src/search.ts');
  assert.deepEqual(
    collectionFromText('https://space.bilibili.com/12/lists/34'),
    { type: 'collection', id: 34 },
  );
  assert.deepEqual(
    collectionFromText('https://space.bilibili.com/12/lists/34?type=series'),
    { type: 'series', id: 34 },
  );
  assert.deepEqual(
    collectionFromText('https://space.bilibili.com/12?fid=34&ctype=21'),
    { type: 'collection', id: 34 },
  );
  assert.equal(
    collectionFromText('https://space.bilibili.com/12?fid=34&ctype=11'),
    null,
  );
});
