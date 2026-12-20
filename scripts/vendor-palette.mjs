import { createHash } from 'node:crypto'
/** 将工作区已有的纯 JS JPEG / Vibrant 实现打入小程序；不下载代码或改变原版依赖。 */
import { readFile, writeFile, copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import webpack from 'webpack'

const root = fileURLToPath(new URL('../', import.meta.url))
const workspace = root

const modules = {
	'jpeg-js/lib/decoder.js': ['jpeg-js', '0.4.4', 'lib/decoder.js'],
	'@vibrant/quantizer-mmcq': [
		'@vibrant/quantizer-mmcq',
		'4.0.4',
		'dist/esm/index.js',
	],
	'@vibrant/generator-default': [
		'@vibrant/generator-default',
		'4.0.4',
		'dist/esm/index.js',
	],
}

modules['@vibrant/color'] = ['@vibrant/color', '4.0.4', 'dist/esm/index.js']

modules['@vibrant/image'] = ['@vibrant/image', '4.0.4', 'dist/esm/index.js']

const alias = {}
const manifest = []

for (const [name, [pkg, version, entry]] of Object.entries(modules)) {
	const dir = resolve(
		workspace,
		`node_modules/.pnpm/${pkg.replace('/', '+')}@${version}/node_modules/${pkg}`,
	)

	const info = JSON.parse(await readFile(resolve(dir, 'package.json'), 'utf8'))

	if (info.name !== pkg || info.version !== version)
		throw new Error(`需要工作区已安装 ${pkg}@${version}`)
	alias[name + '$'] = resolve(dir, entry)
	manifest.push({
		name: pkg,
		version,
		entry,
		sha256: createHash('sha256')
			.update(await readFile(resolve(dir, entry)))
			.digest('hex'),
		license: pkg === 'jpeg-js' ? 'BSD-3-Clause AND Apache-2.0' : info.license,
	})
}

const compiler = webpack({
	mode: 'production',
	target: ['web', 'es2017'],
	entry: resolve(root, 'scripts/palette-entry.mjs'),
	output: {
		path: resolve(root, 'src/features/player/vendor'),
		filename: 'image-palette.cjs',
		library: { type: 'commonjs2', export: 'default' },
	},
	resolve: { alias, fallback: { buffer: false } },
	optimization: { minimize: true },
	performance: { hints: false },
})

await new Promise((done, fail) =>
	compiler.run((error, stats) => {
		compiler.close(() => {})

		if (error) fail(error)
		else if (stats.hasErrors())
			fail(new Error(stats.toString({ all: false, errors: true })))
		else done()
	}),
)

await writeFile(
	resolve(root, 'src/features/player/vendor/manifest.json'),
	JSON.stringify(manifest, null, 2) + '\n',
)

await copyFile(
	resolve(
		workspace,
		'node_modules/.pnpm/node-vibrant@4.0.4/node_modules/node-vibrant/LICENSE.md',
	),
	resolve(root, 'src/features/player/vendor/VIBRANT-LICENSE.md'),
)

await copyFile(
	resolve(
		workspace,
		'node_modules/.pnpm/jpeg-js@0.4.4/node_modules/jpeg-js/LICENSE',
	),
	resolve(root, 'src/features/player/vendor/JPEG-LICENSE'),
)

process.stdout.write('已从工作区生成 JPEG + MMCQ + Vibrant 纯 JS 提色模块。\n')

await writeFile(resolve(root,'src/features/player/vendor/JPEG-LICENSE'), (await readFile(resolve(workspace,'node_modules/.pnpm/jpeg-js@0.4.4/node_modules/jpeg-js/LICENSE'),'utf8')) + '\n\nJPEG decoder: Copyright 2011 notmasteryet; Apache-2.0.\n\n' + (await readFile(resolve(root,'node_modules/typescript/LICENSE.txt'),'utf8')))
