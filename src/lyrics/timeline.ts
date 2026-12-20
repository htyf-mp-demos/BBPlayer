import type { LyricLine } from '@bbplayer/splash'

/** 返回当前播放位置对应的歌词行；首行之前保持首行，空列表返回 -1；与原版 useLyricSync 的初始行一致。 */
export function activeLyricIndex(
	lines: Pick<LyricLine, 'startTime'>[],
	timeMs: number,
) {
	let left = 0
	let right = lines.length

	while (left < right) {
		const middle = Math.floor((left + right) / 2)

		if (lines[middle].startTime <= timeMs) left = middle + 1
		else right = middle
	}

	return lines.length ? Math.max(0, left - 1) : -1
}
