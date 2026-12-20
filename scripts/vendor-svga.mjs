import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const packageDir = process.argv[2] ? resolve(process.argv[2]) : undefined;
if (!packageDir) throw new Error('传入已安装的 svga 2.1.1 包目录');
const pkg = JSON.parse(readFileSync(resolve(packageDir, 'package.json'), 'utf8'));
if (pkg.name !== 'svga' || pkg.version !== '2.1.1') throw new Error('需要 svga 2.1.1');
const script = readFileSync(resolve(packageDir, 'dist/index.min.js'), 'utf8');
if (/<\/script/i.test(script)) throw new Error('SVGA script cannot be safely embedded in HTML');
const destination = resolve(scriptDir, '../src/theme/vendor');
writeFileSync(resolve(destination, 'svga-player.json'), JSON.stringify(script));
writeFileSync(resolve(destination, 'SVGA-LICENSE'), readFileSync(resolve(packageDir, 'LICENSE')));
