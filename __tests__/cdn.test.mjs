import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cdnProvider, isMcdnUrl, orderCdnUrls } from '../src/cdn.ts';

test('CDN 优先选择指定服务商，普通节点先于 mcdn，保留原始签名和相对顺序', () => {
  const urls = [
    'https://upos-sz-mirrorhw.bilivideo.com/a?sign=1',
    'https://upos-sz-mirrorali.bilivideo.com/b?os=mcdn&sign=2',
    'https://upos-sz-mirrorali.bilivideo.com/c?sign=3',
    'https://upos-sz-mirrorcos.bilivideo.com/d?sign=4',
    'https://upos-sz-mirrorali.bilivideo.com/e?sign=5',
  ];
  assert.deepEqual(orderCdnUrls(urls, 'ali'), [urls[2], urls[4], urls[0], urls[3], urls[1]]);
  assert.deepEqual(orderCdnUrls(urls, 'auto'), [urls[0], urls[2], urls[3], urls[4], urls[1]]);
  assert.equal(cdnProvider('upos-tf-all-tx.bilivideo.com'), 'tencent');
  assert.equal(cdnProvider('upos-hz-mirrorakam.akamaized.net'), 'akamai');
  assert.equal(isMcdnUrl('https://1.2.3.4/v1/resource/abc'), true);
  assert.equal(isMcdnUrl('https://other.example/v1/resource/abc'), false);
  assert.deepEqual(urls.slice(0, 2), [urls[0], urls[1]]);
});
