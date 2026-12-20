/** 歌单时长兼容详情接口的秒数和搜索接口的分秒字符串。 */
export function durationSeconds(value: number | string | undefined): number {
	// oxlint-disable-next-line anti-slop/no-runtime-typeof -- 搜索和详情接口分别返回时间文本与秒数。
	if (typeof value === 'number')
		return Number.isFinite(value) && value > 0 ? value : 0

	if (!value || !/^\d+(?::\d+){0,2}$/.test(value)) return 0

	const parts = value.split(':').map(Number)

	if (parts.slice(1).some((part) => part >= 60)) return 0

	const seconds = parts.reduce((total, part) => total * 60 + part, 0)

	return Number.isSafeInteger(seconds) ? seconds : 0
}

export function playlistDuration(
	tracks: { unavailable?: boolean; duration?: number | string }[],
) {
	return tracks.reduce(
		(total, track) =>
			total + (track.unavailable ? 0 : durationSeconds(track.duration)),
		0,
	)
}

export function playlistSummary(
	tracks: { unavailable?: boolean; duration?: number | string }[],
): string {
	const unavailable = tracks.filter((track) => track.unavailable).length
	const seconds = playlistDuration(tracks)
	const hours = Math.floor(seconds / 3600)
	const minutes = Math.floor((seconds % 3600) / 60)
	const time = hours ? `${hours} 小时 ${minutes} 分钟` : `${minutes} 分钟`

	const count = unavailable
		? `${tracks.length} 首 ( ${unavailable} 首失效) `
		: `${tracks.length} 首`

	return `${count}歌曲 • 共 ${time}`
}
