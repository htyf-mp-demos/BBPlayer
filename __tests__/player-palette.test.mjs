import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { getFluidBackgroundColors } from '../src/features/player/utils/fluidColors.ts'
import imagePalette from '../src/features/player/vendor/image-palette.cjs'

const { paletteFromRgba, paletteFromJpeg } = imagePalette

void test('整图量化保留真实像素占比，灰白边缘不会抹掉中间的粉色', async () => {
	const pixels = new Uint8ClampedArray(100 * 100 * 4)

	for (let pixel = 0; pixel < 10000; pixel++)
		pixels.set(
			pixel < 2000
				? [250, 250, 250, 255]
				: pixel < 9000
					? [180, 100, 145, 255]
					: [35, 20, 30, 255],
			pixel * 4,
		)
	const palette = await paletteFromRgba(pixels)
	assert.ok(palette.swatches.length > 0)
	assert.ok(palette.dominant.population >= 6000)
	assert.equal(
		palette.swatches.reduce((sum, item) => sum + item.population, 0),
		10000,
	)
	const colors = getFluidBackgroundColors(palette, { colorScheme: 'light' })
	assert.ok(
		colors.some(
			(color) =>
				parseInt(color.slice(1, 3), 16) > parseInt(color.slice(3, 5), 16) + 10,
		),
	)
})

void test('纯 JS JPEG 解码可处理原版头像并生成完整色块，损坏文件拒绝', async () => {
	const bytes = new Uint8Array(
		readFileSync(
			new URL(
				'../src/features/search/bilibili-default-avatar.jpg',
				import.meta.url,
			),
		),
	)

	const palette = await paletteFromJpeg(bytes)
	assert.ok(palette.swatches.length > 4)
	assert.ok(palette.swatches.some((item) => item.population > 0))
	await assert.rejects(paletteFromJpeg(new Uint8Array([0, 1, 2, 3])))
})
