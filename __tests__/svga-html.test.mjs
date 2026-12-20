import test from 'node:test';
import assert from 'node:assert/strict';
import { createSvgaHtml } from '../src/theme/svga-html.ts';

void test('动效页面只接受 Base64，并禁止外部网络', () => {
  const html = createSvgaHtml('YWJjZA==', 'window.SVGA = {};');
  assert.match(html, /default-src 'none'/);
  assert.match(html, /data:application\/octet-stream;base64,YWJjZA==/);
  assert.match(html, /isDisableWebWorker:true/);
  assert.throws(() => createSvgaHtml('</script><script>alert(1)</script>', ''), /动效数据无效/);
  assert.throws(() => createSvgaHtml('', ''), /动效数据无效/);
  assert.throws(() => createSvgaHtml('YWJj', '</script>'), /播放器脚本无效/);
});
