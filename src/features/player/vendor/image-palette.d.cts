import type { FluidPalette } from '../utils/fluidColors'
/** 从 RGBA 像素量化 64 色，并生成原版所需色块。 */
export function paletteFromRgba(
	pixels: Uint8ClampedArray,
): Promise<FluidPalette>
/** 仅接受缩小后、像素数不超过 2 MP 的 JPEG。 */
export function paletteFromJpeg(bytes: Uint8Array): Promise<FluidPalette>

declare const imagePalette: { paletteFromRgba: typeof paletteFromRgba; paletteFromJpeg: typeof paletteFromJpeg };
export default imagePalette;
