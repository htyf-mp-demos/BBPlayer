/** 从本次构建配置生成持久分享二维码；不上传或发布产物。 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const root = new URL('../', import.meta.url);
const config = JSON.parse(await readFile(new URL('dist/app.json', root), 'utf8'));

if (!config.appid || !config.appUrlConfig || !config.zipUrl || !config.version) {
  throw new Error('请先完成 HTYF 构建，分享配置缺少必要字段');
}

const shareUrl = `https://mp.dagouzhi.com/share?data=${encodeURIComponent(JSON.stringify(config))}`;
const imagePath = fileURLToPath(new URL('docs/assets/htyf-share-qr.png', root));

await QRCode.toFile(imagePath, shareUrl, { margin: 4, width: 800 });

const readmePath = new URL('README.md', root);
const readme = await readFile(readmePath, 'utf8');
const next = readme.replace(/\[构建分享链接 \/ Build share link\]\(https:\/\/mp\.dagouzhi\.com\/share\?data=[^\n]*\)/, `[构建分享链接 / Build share link](${shareUrl})`);

if (next === readme && !readme.includes(shareUrl)) throw new Error('README 中没有找到构建分享链接');

await writeFile(readmePath, next);

process.stdout.write(`已生成 v${config.version} 分享二维码与文档链接，未发布。\n`);
