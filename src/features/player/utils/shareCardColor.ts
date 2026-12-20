import type { ImageColorsResult } from 'react-native-image-colors';

export const DEFAULT_SHARE_COLOR = '#41354e';

/** 宿主的 iOS 和 Android 调色板字段不同，统一转换为易读的深色背景。 */
export function shareCardColor(palette: ImageColorsResult, dark: boolean): string {
  const color = palette.platform === 'ios'
    ? palette.background
    : dark ? palette.darkMuted || palette.muted : palette.lightMuted || palette.muted;

  const match = /^#([\da-f]{6})$/i.exec(color);

  if (!match) return DEFAULT_SHARE_COLOR;
  const rgb = [0, 2, 4].map(offset => parseInt(match[1].slice(offset, offset + 2), 16));
  const brightness = (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255;
  const factor = brightness > 0.35 ? 0.35 / brightness : 1;

  return `#${rgb.map(value => Math.round(value * factor).toString(16).padStart(2, '0')).join('')}`;
}
