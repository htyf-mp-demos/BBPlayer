/** 从原版 FluidBackground 拆出的配色算法；不依赖宿主未提供的 Skia 或提色原生模块。 */
export interface ColorInfo {
	hex: string
	population: number
}

export interface FluidPalette {
	swatches?: ColorInfo[]
	dominant?: ColorInfo | null
	vibrant?: ColorInfo | null
	lightVibrant?: ColorInfo | null
	darkVibrant?: ColorInfo | null
	muted?: ColorInfo | null
	lightMuted?: ColorInfo | null
	darkMuted?: ColorInfo | null
}

type ExtractedPalette = FluidPalette

export type FluidBackgroundColors = readonly [string, string, string, string]

export type FluidBackgroundColorScheme = 'light' | 'dark'

export interface FluidBackgroundColorOptions {
	fallbackColor?: string
	colorScheme?: FluidBackgroundColorScheme
}

function hexToHsv(hex: string) {
	const rgb = [1, 3, 5].map(
		(offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255,
	)

	const [r, g, b] = rgb
	const max = Math.max(r, g, b)
	const min = Math.min(r, g, b)
	const delta = max - min

	const hue = !delta
		? 0
		: (max === r
				? (g - b) / delta
				: max === g
					? (b - r) / delta + 2
					: (r - g) / delta + 4) * 60

	return {
		hue: (hue + 360) % 360,
		saturation: max ? (delta / max) * 100 : 0,
		value: max * 100,
	}
}

// 与原版 color 库的 HSL -> RGB 及 8 位通道取整一致。
function hslToHex(h: number, s: number, l: number) {
	h = (((h % 360) + 360) % 360) / 360
	s = Math.max(0, Math.min(100, s)) / 100
	l = Math.max(0, Math.min(100, l)) / 100
	const t2 = l < 0.5 ? l * (1 + s) : l + s - l * s
	const t1 = 2 * l - t2

	const rgb = [h + 1 / 3, h, h - 1 / 3].map((channel) => {
		if (channel < 0) channel += 1

		if (channel > 1) channel -= 1

		const value =
			channel * 6 < 1
				? t1 + (t2 - t1) * 6 * channel
				: channel * 2 < 1
					? t2
					: channel * 3 < 2
						? t1 + (t2 - t1) * (2 / 3 - channel) * 6
						: t1

		return Math.round(value * 255)
			.toString(16)
			.padStart(2, '0')
	})

	return `#${rgb.join('').toUpperCase()}`
}

/** 原版三个渐变的端点；elapsed 为毫秒，period 允许负值（逆时针）。 */
export function gradientEndpoints(
	width: number,
	height: number,
	elapsed: number,
	period: number,
) {
	'worklet'
	const angle = (elapsed / period) * Math.PI * 2
	const x1 = width / 2 + (Math.sin(angle) * height) / 2
	const y1 = height / 2 - (Math.cos(angle) * height) / 2

	return { x1, y1, x2: width - x1, y2: height - y1 }
}

const LIGHTNESS_BANDS: Record<
	FluidBackgroundColorScheme,
	readonly [number, number]
> = {
	dark: [10, 44],
	light: [70, 96],
}

/** 饱和度下限避免灰脏，上限避免过艳。 */
const SATURATION_BANDS: Record<
	FluidBackgroundColorScheme,
	readonly [number, number]
> = {
	dark: [26, 62],
	light: [18, 46],
}

/**
 * 单层渐变两端点的明度差占明度区间的比例。
 * 太小时四色会挤在一起，流光看起来像静止的纯色块。
 */
const LIGHTNESS_SPREAD: Record<FluidBackgroundColorScheme, number> = {
	dark: 0.55,
	light: 0.5,
}

/** 派生色的最大色相偏移；保持邻近色，避免互补色混合发灰。 */
const HUE_OFFSET = 28

/** 种子色饱和度过低时色相不可靠，直接走中性灰阶。 */
const MIN_SEED_SATURATION = 15

/** 画面里真正的彩色像素占比低于该值时按无彩色处理。 */
const ACHROMATIC_RATIO = 0.08

/** 加权色相向量的相对长度低于该值时，认为多个色相相互抵消。 */
const HUE_CANCELLATION_RATIO = 0.15

/** 肤色色相区间；命中后压低饱和度，避免整片背景发红。 */
const SKIN_HUE_MIN = 8
const SKIN_HUE_MAX = 55
const SKIN_SATURATION_CAP = 46
const SKIN_MIN_VALUE = 45

const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max)

interface FluidSeed {
	hue: number
	saturation: number
	value: number
}

/** 把色块转成 HSV，并用 s×v 近似感知色度（HSL 饱和度会把深色像素误判成高饱和）。 */
function toSample(swatch: ColorInfo) {
	const { hue, saturation, value } = hexToHsv(swatch.hex)

	return {
		population: Math.max(swatch.population, 1),
		hue: Number.isFinite(hue) ? hue : 0,
		saturation,
		value,
		chroma: (saturation / 100) * (value / 100),
	}
}

/**
 * 按"占比 × 色度"求主色相：记住画面里面积最大的那种颜色，
 * 而不是被角落的小面积高饱和色块带跑。
 */
function pickFluidSeed(swatches: ColorInfo[]): FluidSeed | null {
	const samples = swatches.map(toSample)

	const totalPopulation = samples.reduce(
		(sum, sample) => sum + sample.population,
		0,
	)

	if (totalPopulation <= 0) return null

	let weightSum = 0
	let cosSum = 0
	let sinSum = 0
	let saturationSum = 0
	let valueSum = 0
	let coloredPopulation = 0
	let dominantWeight = 0
	let dominantSample: (typeof samples)[number] | null = null

	for (const sample of samples) {
		if (sample.chroma < 0.02) continue

		const weight = sample.population * sample.chroma
		const radians = (sample.hue * Math.PI) / 180

		weightSum += weight
		cosSum += Math.cos(radians) * weight
		sinSum += Math.sin(radians) * weight
		saturationSum += sample.saturation * weight
		valueSum += sample.value * weight
		coloredPopulation += sample.population

		if (weight > dominantWeight) {
			dominantWeight = weight
			dominantSample = sample
		}
	}

	if (weightSum <= 0) return null

	if (coloredPopulation / totalPopulation < ACHROMATIC_RATIO) return null

	// 等面积互补色（如红 + 青）的加权方向会相互抵消，此时平均色相没有意义，
	// 退回到权重最大的单个色块，避免凭空生成封面里不存在的颜色。
	if (Math.hypot(cosSum, sinSum) < weightSum * HUE_CANCELLATION_RATIO) {
		if (!dominantSample || dominantSample.saturation < MIN_SEED_SATURATION) {
			return null
		}

		return {
			hue: dominantSample.hue,
			saturation: dominantSample.saturation,
			value: dominantSample.value,
		}
	}

	const hue = ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360
	const saturation = saturationSum / weightSum

	if (saturation < MIN_SEED_SATURATION) return null

	return {
		hue,
		saturation,
		value: valueSum / weightSum,
	}
}

/**
 * 从封面调色板统计主色相，在邻近色域内派生出两组渐变端点，
 * 并把明度约束到主题对应的区间：色相和谐，且背景永远落在可控明暗范围内。
 */
export function getFluidBackgroundColors(
	palette: ExtractedPalette | null | undefined,
	{
		fallbackColor = '#202124',
		colorScheme = 'dark',
	}: FluidBackgroundColorOptions = {},
): FluidBackgroundColors {
	const swatches =
		palette?.swatches && palette.swatches.length > 0
			? palette.swatches
			: [
					palette?.vibrant,
					palette?.lightVibrant,
					palette?.darkVibrant,
					palette?.dominant,
					palette?.muted,
					palette?.lightMuted,
					palette?.darkMuted,
				].filter(
					(swatch): swatch is ColorInfo =>
						swatch !== null && swatch !== undefined,
				)

	// 提色尚未完成：沿用外部背景色，避免先闪一帧灰阶。
	if (swatches.length === 0) {
		return [fallbackColor, fallbackColor, fallbackColor, fallbackColor]
	}

	const [minLightness, maxLightness] = LIGHTNESS_BANDS[colorScheme]
	const midLightness = (minLightness + maxLightness) / 2

	const lightnessSpread =
		(maxLightness - minLightness) * LIGHTNESS_SPREAD[colorScheme]

	const seed = pickFluidSeed(swatches)

	// 无彩色（灰 / 黑 / 白 / 饱和度太低）：只做明度层次，不凭空造色相。
	if (!seed) {
		const neutral = (lightness: number) =>
			hslToHex(0, 0, clamp(lightness, minLightness, maxLightness))

		return [
			neutral(midLightness - lightnessSpread),
			neutral(midLightness + lightnessSpread),
			neutral(midLightness + lightnessSpread * 1.1),
			neutral(midLightness - lightnessSpread * 1.1),
		]
	}

	const isSkinTone =
		seed.hue >= SKIN_HUE_MIN &&
		seed.hue <= SKIN_HUE_MAX &&
		seed.value >= SKIN_MIN_VALUE &&
		seed.saturation <= 70

	const saturation = clamp(
		isSkinTone
			? Math.min(seed.saturation, SKIN_SATURATION_CAP)
			: seed.saturation,
		...SATURATION_BANDS[colorScheme],
	)

	const colorAt = (hueOffset: number, lightness: number, sat = saturation) =>
		hslToHex(
			(seed.hue + hueOffset + 360) % 360,
			sat,
			clamp(lightness, minLightness, maxLightness),
		)

	// A: [H, H+Δ]，B: [H-Δ, H]，共用同一邻近色簇。
	return [
		colorAt(0, midLightness - lightnessSpread),
		colorAt(HUE_OFFSET, midLightness + lightnessSpread, saturation * 1.04),
		colorAt(-HUE_OFFSET, midLightness + lightnessSpread * 1.1),
		colorAt(0, midLightness - lightnessSpread * 1.1, saturation * 0.98),
	]
}
