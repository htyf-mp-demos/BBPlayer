import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCookie } from '../src/cookie.ts';

test('手动 Cookie 保留编码值和等号，去除多余空格，保留首次出现的键', () => {
  assert.equal(
    normalizeCookie(' SESSDATA=abc%2Cdef== ; bili_jct=xyz; SESSDATA=old; '),
    'SESSDATA=abc%2Cdef==; bili_jct=xyz',
  );
  assert.equal(normalizeCookie('   '), '');
});

test('手动 Cookie 拒绝无键值对和嵌入请求头的换行', () => {
  assert.throws(() => normalizeCookie('SESSDATA'), /格式无效/);
  assert.throws(
    () => normalizeCookie('SESSDATA=ok\r\nInjected: value'),
    /控制字符/,
  );
  assert.throws(() => normalizeCookie('bad key=value'), /无效字符/);
});
