import { DefaultGenerator } from '@vibrant/generator-default'
import { MMCQ } from '@vibrant/quantizer-mmcq'
import decode from 'jpeg-js/lib/decoder.js'

const swatch = (value) =>
	value ? { hex: value.hex, population: value.population } : null

/** 原版 swift-vibrant 同类 MMCQ 64 色量化与默认生成器，保留真实像素占比。 */
export async function paletteFromRgba(pixels) {
	const swatches = MMCQ(pixels, { colorCount: 64 }).sort(
		(a, b) => b.population - a.population,
	)

	const palette = await DefaultGenerator(swatches)

	return {
		swatches: swatches.map(swatch),
		dominant: swatch(swatches[0]),
		vibrant: swatch(palette.Vibrant),
		lightVibrant: swatch(palette.LightVibrant),
		darkVibrant: swatch(palette.DarkVibrant),
		muted: swatch(palette.Muted),
		lightMuted: swatch(palette.LightMuted),
		darkMuted: swatch(palette.DarkMuted),
	}
}

/** 解码经过原生缩小的 JPEG，限制内存与像素数；不使用 Node Buffer。 */
export async function paletteFromJpeg(bytes) {
	const image = decode(bytes, {
		useTArray: true,
		maxResolutionInMP: 2,
		maxMemoryUsageInMB: 32,
	})

	return paletteFromRgba(new Uint8ClampedArray(image.data))
}

export default { paletteFromRgba, paletteFromJpeg }
