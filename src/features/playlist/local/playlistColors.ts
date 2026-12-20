import {
	clampHslLightness,
	hexToHsl,
	hslToString,
} from '../../../../../../../github/BBPlayer/apps/mobile/src/utils/color.ts'
import type { FluidPalette as ExtractedPalette } from '../../player/utils/fluidColors'

const DARK_BACKGROUND_MIN_LIGHTNESS = 10
const DARK_BACKGROUND_MAX_LIGHTNESS = 18
const LIGHT_BACKGROUND_MIN_LIGHTNESS = 90
const LIGHT_BACKGROUND_MAX_LIGHTNESS = 96
const DARK_BAR_MIN_LIGHTNESS = 16
const DARK_BAR_MAX_LIGHTNESS = 24
const LIGHT_BAR_MIN_LIGHTNESS = 86
const LIGHT_BAR_MAX_LIGHTNESS = 92
const BACKGROUND_MAX_SATURATION = 38

function getDominantColor(
	palette: ExtractedPalette | undefined,
	isDarkMode: boolean,
): string | undefined {
	if (!palette) return undefined

	if (isDarkMode) {
		return palette.darkMuted?.hex ?? palette.muted?.hex
	} else {
		return palette.lightMuted?.hex ?? palette.muted?.hex
	}
}

function computeBackgroundColor(
	hexColor: string | undefined,
	isDarkMode: boolean,
	fallbackColor: string,
): string {
	if (!hexColor) return fallbackColor

	if (isDarkMode) {
		return clampHslLightness(
			hexColor,
			DARK_BACKGROUND_MIN_LIGHTNESS,
			DARK_BACKGROUND_MAX_LIGHTNESS,
			BACKGROUND_MAX_SATURATION,
		)
	}

	return clampHslLightness(
		hexColor,
		LIGHT_BACKGROUND_MIN_LIGHTNESS,
		LIGHT_BACKGROUND_MAX_LIGHTNESS,
		BACKGROUND_MAX_SATURATION,
	)
}

function computeNowPlayingBarColor(
	hexColor: string | undefined,
	isDarkMode: boolean,
): string | undefined {
	if (!hexColor) return undefined

	if (isDarkMode) {
		return clampHslLightness(
			hexColor,
			DARK_BAR_MIN_LIGHTNESS,
			DARK_BAR_MAX_LIGHTNESS,
			BACKGROUND_MAX_SATURATION,
		)
	}

	return clampHslLightness(
		hexColor,
		LIGHT_BAR_MIN_LIGHTNESS,
		LIGHT_BAR_MAX_LIGHTNESS,
		BACKGROUND_MAX_SATURATION,
	)
}

export interface PlaylistBackgroundColorResult {
	backgroundColor: string
	nowPlayingBarColor: string | undefined
	primaryButtonColor?: string
	primaryButtonTextColor?: string
	secondaryButtonContainerColor?: string
	secondaryButtonIconColor?: string
}

/** 原版配色函数与阈值，输入由目标的现有提色边界提供。 */
export function getPlaylistColors(
	palette: ExtractedPalette | undefined,
	isDarkMode: boolean,
	fallbackColor: string,
	pureWhiteBackground: boolean,
): PlaylistBackgroundColorResult {
	if (pureWhiteBackground) {
		return { backgroundColor: '#FFFFFF', nowPlayingBarColor: '#FFFFFF' }
	}

	const dominantColor = getDominantColor(palette, isDarkMode)

	const backgroundColor = computeBackgroundColor(
		dominantColor,
		isDarkMode,
		fallbackColor,
	)

	const nowPlayingBarColor = computeNowPlayingBarColor(
		dominantColor,
		isDarkMode,
	)

	let primaryButtonColor: string | undefined
	let primaryButtonTextColor: string | undefined
	let secondaryButtonContainerColor: string | undefined
	let secondaryButtonIconColor: string | undefined

	if (dominantColor) {
		const hsl = hexToHsl(dominantColor)
		primaryButtonColor = hslToString(
			hsl.h,
			Math.max(hsl.s, 40),
			isDarkMode ? 50 : 40,
		)
		primaryButtonTextColor = '#FFFFFF'
		secondaryButtonContainerColor = hslToString(
			hsl.h,
			Math.max(hsl.s, 40),
			isDarkMode ? 22 : 88,
		)
		secondaryButtonIconColor = hslToString(
			hsl.h,
			Math.max(hsl.s, 50),
			isDarkMode ? 75 : 30,
		)
	}

	return {
		backgroundColor,
		nowPlayingBarColor,
		primaryButtonColor,
		primaryButtonTextColor,
		secondaryButtonContainerColor,
		secondaryButtonIconColor,
	}
}
