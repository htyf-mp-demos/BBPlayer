import type { FluidPalette } from './fluidColors'

/** 原版普通渐变的色块优先级；无色块时保留主题背景。 */
export function playerBackgroundColor(
	palette: FluidPalette | undefined,
	dark: boolean,
	fallback: string,
): string {
	return (
		(dark ? palette?.darkMuted?.hex : palette?.lightMuted?.hex) ??
		palette?.muted?.hex ??
		fallback
	)
}
