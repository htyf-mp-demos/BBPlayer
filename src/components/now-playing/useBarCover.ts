import { useEffect, useState } from 'react'

import type { Part, VideoResult } from '../../bilibili'
import {
	getCachedCoverUri,
	subscribeCachedCovers,
} from '../../downloads/native'

/** 保留源码 resolveTrackCover 的本地封面优先级；旧歌曲的异步读取不能覆盖新歌曲。 */
export function useBarCover(video: VideoResult | null, part: Part | undefined) {
	const [cached, setCached] = useState<{ key: string; uri?: string }>()
	const key = video && part ? `${video.bvid}:${part.cid}` : ''

	useEffect(() => {
		let active = true
		let generation = 0

		const load = () => {
			const request = ++generation

			if (!video || !part) return

			void getCachedCoverUri(video, part)
				.then((uri) => {
					if (active && request === generation) setCached({ key, uri })
				})
				.catch(() => {
					if (active && request === generation) setCached({ key })
				})
		}

		load()
		const unsubscribe = subscribeCachedCovers(load)

		return () => {
			active = false
			unsubscribe()
		}
	}, [key, video, part])

	return (cached?.key === key ? cached.uri : undefined) ?? video?.pic
}
