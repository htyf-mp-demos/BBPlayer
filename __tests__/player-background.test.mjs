import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import vm from 'node:vm'

import { playerBackgroundColor } from '../src/features/player/utils/backgroundColor.ts'
import {
	getFluidBackgroundColors,
	gradientEndpoints,
} from '../src/features/player/utils/fluidColors.ts'

const require = createRequire(new URL('../package.json', import.meta.url))

// 使用原版锁定的 color 5.0.3 作为配色参考，避免借用 Paper 的旧版转换器。
const Color = (await import('color')).default
const ts = require('typescript')

const source = readFileSync(
	new URL(
		'../../../../github/BBPlayer/apps/mobile/src/features/player/components/visuals/FluidBackground.tsx',
		import.meta.url,
	),
	'utf8',
)

const algorithm = source
	.slice(
		source.indexOf('const LIGHTNESS_BANDS:'),
		source.indexOf('interface RotatingGradientProps'),
	)
	.replace('export function', 'function')

const reference = vm.runInNewContext(
	ts.transpile(algorithm) + '\ngetFluidBackgroundColors',
	{ Color },
)

const swatch = (hex, population = 1) => ({ hex, population })

void test('普通渐变使用原版 muted 优先级与主题背景，不再混白', () => {
	const palette = {
		lightMuted: swatch('#f0c0d0'),
		darkMuted: swatch('#403040'),
		muted: swatch('#906080'),
	}

	assert.equal(playerBackgroundColor(palette, false, '#fafafa'), '#f0c0d0')
	assert.equal(playerBackgroundColor(palette, true, '#fafafa'), '#403040')
	assert.equal(
		playerBackgroundColor({ muted: swatch('#906080') }, false, '#fafafa'),
		'#906080',
	)
	assert.equal(playerBackgroundColor(undefined, false, '#fafafa'), '#fafafa')
})

void test('相同色块输入的流体配色与原版源码一致', () => {
	const palettes = [
		undefined,
		{},
		{ swatches: [swatch('#808080')] },
		{ swatches: [swatch('#d582aa', 90), swatch('#ab0711', 10)] },
		{ swatches: [swatch('#ff0000'), swatch('#00ffff')] },
		{ swatches: [swatch('#ad723c', 50), swatch('#001324', 50)] },
		{ muted: swatch('#BCA1B4'), vibrant: swatch('#e0339c') },
	]

	for (let index = 0; index < 100; index++) {
		palettes.push({
			swatches: Array.from({ length: 8 }, (_, step) =>
				swatch(
					`#${((index * 7919 + step * 123457) % 0x1000000).toString(16).padStart(6, '0')}`,
					step + 1,
				),
			),
		})
	}

	for (const palette of palettes)
		for (const colorScheme of ['light', 'dark']) {
			const options = { fallbackColor: '#f0e8f4', colorScheme }
			assert.deepEqual(
				getFluidBackgroundColors(palette, options),
				Array.from(reference(palette, options)),
			)
		}
})

void test('渐变端点长度等于高度，180 秒三层共同回绕且反向层逆时针', () => {
	for (const period of [60000, -36000, 45000]) {
		const start = gradientEndpoints(402, 874, 0, period)
		const wrapped = gradientEndpoints(402, 874, 180000, period)
		assert.equal(start.y1, 0)
		assert.ok(Math.abs(start.x1 - wrapped.x1) < 1e-10)
		assert.ok(Math.abs(start.y1 - wrapped.y1) < 1e-10)
		const next = gradientEndpoints(402, 874, 1000, period)
		assert.ok(
			Math.abs(Math.hypot(next.x2 - next.x1, next.y2 - next.y1) - 874) < 1e-10,
		)
		assert.equal(Math.sign(next.x1 - 201), Math.sign(period))
	}
})
