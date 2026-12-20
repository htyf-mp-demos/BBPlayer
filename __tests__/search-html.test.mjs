import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeSearchText, decodeSearchVideoTitle } from '../src/search-html.ts';

void test('搜索结果按原版顺序处理高亮标记和完整 HTML 字符引用', () => {
  assert.equal(decodeSearchText('<em class="keyword">A &amp; B</em> &#x1F3B5; &copy;'), 'A & B 🎵 ©');
  assert.equal(decodeSearchText('&lt;UP主&gt; &nbsp;'), '<UP主> \u00a0');
  assert.equal(decodeSearchVideoTitle('&lt;em class="x"&gt;音乐&lt;/em&gt; &amp; &#39;'), "音乐 & '");
});
