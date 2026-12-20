/** 从只读原版资源生成小程序可用的 SVG 帧，不依赖宿主新增原生模块。 */
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { controlFrames } from './player-control-frames.mjs';

const root = new URL('../', import.meta.url);
const names = ['play-pause', 'skip-prev', 'skip-next', 'rewind-15', 'fast-forward-15'];
const animations = {};

for (const name of names) {
  const source = await readFile(new URL(`../../../github/BBPlayer/apps/mobile/src/assets/lottie/${name}.json`, root));
  animations[name] = { sourceSha256: createHash('sha256').update(source).digest('hex'), ...controlFrames(JSON.parse(source)) };
}

await mkdir(new URL('src/features/player/assets/', root), { recursive: true });

await writeFile(new URL('src/features/player/assets/controls.json', root), JSON.stringify(animations));

process.stdout.write('已从原版生成五枚播放器 SVG 动效。\n');
