import { useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'

import { resolveArtworkUri } from '../../../components/common/SourceArtwork'
import { emitRuntimeEvent } from '../../../logs/events'
import type { FluidPalette } from '../../player/utils/fluidColors'
import { getPlayerPalette } from '../../player/utils/palette-native'

import { getPlaylistColors } from './playlistColors'

/** 原版前台提色时序；复用小程序已有缩图／量化边界，取消旧封面请求。 */
export function usePlaylistColors(
	cover: string | undefined,
	isDarkMode: boolean,
	fallbackColor: string,
	pureWhiteBackground: boolean,
) {
	const [palette, setPalette] = useState<FluidPalette>()
	const [appState, setAppState] = useState(AppState.currentState)
	useEffect(() => {
		const listener = AppState.addEventListener('change', setAppState)

		return () => listener.remove()
	}, [])
	useEffect(() => {
		if (!cover || pureWhiteBackground) {
			setPalette(undefined)

			return
		}

		if (appState !== 'active') return
		const controller = new AbortController()
		const uri = resolveArtworkUri(cover, 800)

		if (!uri) return
		getPlayerPalette(uri, controller.signal)
			.then((result) => {
				if (!controller.signal.aborted) setPalette(result)
			})
			.catch(() => {
				if (!controller.signal.aborted)
					emitRuntimeEvent('warning', 'playlist.cover.failed')
			})

		return () => controller.abort()
	}, [cover, pureWhiteBackground, appState])

	return useMemo(
		() =>
			getPlaylistColors(
				palette,
				isDarkMode,
				fallbackColor,
				pureWhiteBackground,
			),
		[palette, isDarkMode, fallbackColor, pureWhiteBackground],
	)
}
