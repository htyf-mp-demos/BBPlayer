/** packages/expo-wavy-slider/src/PlainSlider.tsx 的轨道几何，供宿主 SVG 和 UI worklet 共用。 */
export function sliderGeometry(width: number, height: number, fraction: number, thumbWidth: number, thickness: number, waveHeight = 0, waveSpread = 1, waveShift = 0) {
  'worklet';
  const progress = Math.min(1, Math.max(0, fraction));
  const centerY = height / 2;
  const startX = thickness / 2;
  const endX = progress * width - thumbWidth / 2 - 6 - thickness / 2;
  let active = '';

  if (thickness > 0 && endX > startX) {
    const amplitude = Math.abs(waveHeight) / 2;
    const waveY = (offset: number) => centerY + Math.sin((offset + waveShift) * waveSpread / 30 * Math.PI * 2) * amplitude;
    active = `M${startX} ${waveY(0)}`;

    if (amplitude !== 0) {
      for (let x = startX + 1; x < endX; x++) active += ` L${x} ${waveY(x - startX)}`;
    }

    active += ` L${endX} ${waveY(endX - startX)}`;
  }

  const inactiveStart = progress * width + thumbWidth / 2 + 6 + thickness / 2;
  const inactiveEnd = width - thickness / 2;
  const stopX = width - Math.max(thickness / 2, 2);

  return {
    active,
    inactive: thickness > 0 && inactiveEnd > inactiveStart ? `M${inactiveStart} ${centerY} L${inactiveEnd} ${centerY}` : '',
    stopX,
    stopRadius: inactiveStart < stopX - 2 ? 2 : 0,
    thumbX: progress * width - thumbWidth / 2,
  };
}

/** 音乐可见轨道占整行 90%，整行点按/拖动都按同一个可见轨道换算。 */
export function sliderFraction(x: number, width: number, podcast: boolean) {
  'worklet';
  const trackWidth = width * (podcast ? 1 : 0.9);

  return trackWidth > 0 ? Math.min(1, Math.max(0, (x - (width - trackWidth) / 2) / trackWidth)) : 0;
}

// 沿用原版时间格式函数；调用方按原版先取整。
export const formatDurationToHHMMSS = (seconds: number): string => {
	'worklet'
	const hours = Math.floor(seconds / 3600)
	const minutes = Math.floor((seconds % 3600) / 60)
	const remainingSeconds = seconds % 60

	if (hours === 0) {
		return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
	}

	return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}
