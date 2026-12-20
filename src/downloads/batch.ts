import type { Part, VideoResult } from '../bilibili'

export interface BatchDownloadDependencies {
	getParts(bvid: string, signal: AbortSignal): Promise<Part[]>
	enqueue(video: VideoResult, part: Part, signal: AbortSignal): Promise<boolean>
	getKnownPart(video: VideoResult, cid: number): Part | undefined
}

/** 每条歌单曲目对应指定分 P；未指定时使用首个分 P。 */
export async function enqueuePlaylistDownloads(
	tracks: VideoResult[],
	deps: BatchDownloadDependencies,
	signal: AbortSignal,
	onProgress: (current: number, total: number) => void,
) {
	const cache = new Map<string, Promise<Part[]>>()
	const seen = new Set<string>()
	const failures: string[] = []

	let added = 0,
		skipped = 0,
		cancelled = false

	for (let index = 0; index < tracks.length; index++) {
		if (signal.aborted) {
			cancelled = true
			break
		}

		const video = tracks[index]
		onProgress(index + 1, tracks.length)

		try {
			if (video.unavailable) throw new Error('视频已失效')

			if (!/^BV[0-9A-Za-z]+$/.test(video.bvid)) throw new Error('视频编号无效')

			if (
				video.cid !== undefined &&
				(!Number.isSafeInteger(video.cid) || video.cid <= 0)
			)
				throw new Error('分 P 编号无效')
			let part = video.cid ? deps.getKnownPart(video, video.cid) : undefined

			if (!part) {
				let request = cache.get(video.bvid)

				if (!request) {
					request = deps.getParts(video.bvid, signal)
					cache.set(video.bvid, request)
				}

				const parts = await request

				if (signal.aborted) {
					cancelled = true
					break
				}

				part = video.cid
					? parts.find((item) => item.cid === video.cid)
					: parts[0]
			}

			if (!part)
				throw new Error(video.cid ? '指定分 P 不存在' : '视频没有可用分 P')
			const key = `${video.bvid}:${part.cid}`

			if (seen.has(key)) {
				skipped++
				continue
			}

			const accepted = await deps.enqueue(video, part, signal)

			if (accepted) added++
			else if (!signal.aborted) skipped++
			seen.add(key)

			if (signal.aborted) {
				cancelled = true
				break
			}
		} catch (error) {
			if (signal.aborted) {
				cancelled = true
				break
			}

			failures.push(
				`${video.title}：${error instanceof Error ? error.message : '添加失败'}`,
			)
		}
	}

	return { added, skipped, failures, cancelled }
}
