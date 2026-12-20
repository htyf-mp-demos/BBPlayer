import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run at repository root; pnpm reports the actual resolved dependency tree.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projects = JSON.parse(execFileSync('pnpm', ['list', '--prod', '--depth', 'Infinity', '--json'], { cwd: root, maxBuffer: 32 * 1024 * 1024, encoding: 'utf8' }));
const libraries = new Map();

function visit(dependencies) {
  for (const [name, dependency] of Object.entries(dependencies ?? {})) {
    if (dependency.path && !name.startsWith('@bbplayer/')) {
      const id = `${name}@${dependency.version}`;

      if (!libraries.has(id)) {
        // The lockfile also describes optional binaries for other platforms.
        if (existsSync(resolve(dependency.path, 'package.json'))) {
          const pkg = JSON.parse(readFileSync(resolve(dependency.path, 'package.json'), 'utf8'));
          const file = readdirSync(dependency.path).find(entry => /^licen[cs]e(?:\.(?:md|txt|markdown))?$/i.test(entry));
          const content = file ? readFileSync(resolve(dependency.path, file), 'utf8') : '';
          // oxlint-disable-next-line anti-slop/no-runtime-typeof -- package.json 是外部元数据，此处只收录字符串字段。
          libraries.set(id, { id, name: pkg.name ?? name, version: dependency.version, license: typeof pkg.license === 'string' ? pkg.license : '', description: typeof pkg.description === 'string' ? pkg.description : '', content });
        }
      }
    }

    visit(dependency.dependencies);
    visit(dependency.optionalDependencies);
  }
}

visit(projects[0]?.dependencies);

visit(projects[0]?.optionalDependencies);

libraries.set('svga@2.1.1', {
  id: 'svga@2.1.1', name: 'svga', version: '2.1.1', license: 'MIT',
  description: 'Lightweight SVGA Web Player',
  content: readFileSync(resolve(root, 'src/theme/vendor/SVGA-LICENSE'), 'utf8'),
});

libraries.set('he@1.2.0', {
  id: 'he@1.2.0', name: 'he', version: '1.2.0', license: 'MIT',
  description: 'A robust HTML entities encoder/decoder with full Unicode support.',
  content: readFileSync(resolve(root, 'src/vendor/he/LICENSE-MIT.txt'), 'utf8'),
});

const paletteVendor = resolve(root, 'src/features/player/vendor');

for (const item of JSON.parse(readFileSync(resolve(paletteVendor, 'manifest.json'), 'utf8'))) {
  const id = `${item.name}@${item.version}`;
  libraries.set(id, { id, name:item.name, version:item.version, license:item.license,
    description:'Player image palette (vendored pure JavaScript)',
    content:readFileSync(resolve(paletteVendor, item.name === 'jpeg-js' ? 'JPEG-LICENSE' : 'VIBRANT-LICENSE.md'), 'utf8') });
}

libraries.set('react-native-fast-squircle@1.1.6', {
 id:'react-native-fast-squircle@1.1.6', name:'react-native-fast-squircle', version:'1.1.6', license:'MIT',
 description:'Ported iOS squircle path geometry (no native dependency)',
 content:readFileSync(resolve(root,'src/features/player/vendor/SQUIRCLE-LICENSE'),'utf8'),
});
const result = [...libraries.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));

if (!result.length) throw new Error('未找到依赖，不能生成空清单');

const destination = resolve(root, 'src/generated/licenses.json');

writeFileSync(destination, JSON.stringify(result));

process.stdout.write(`Wrote ${result.length} resolved packages to ${destination}\n`);
