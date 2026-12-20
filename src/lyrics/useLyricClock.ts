import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { useFrameCallback, useSharedValue } from 'react-native-reanimated'

/** 对应原版 useSmoothProgress：用宿主播放事件校准秒数，在前台逐帧插值。 */
export function useLyricClock(
	timeMs: number,
	playing: boolean,
	speed: number,
	active: boolean,
	endTimeMs?: number,
) {
	const position = useSharedValue(timeMs / 1000)
	const running = useSharedValue(playing)
	const rate = useSharedValue(speed)
	const end = useSharedValue((endTimeMs ?? Infinity) / 1000)

	const [foreground, setForeground] = useState(
		AppState.currentState === 'active',
	)

	useEffect(() => {
		const sub = AppState.addEventListener('change', (value) =>
			setForeground(value === 'active'),
		)

		return () => sub.remove()
	}, [])
	useEffect(() => {
		if (!foreground) return
		const nativePosition = timeMs / 1000

		if (!playing || !active || Math.abs(position.value - nativePosition) > 0.05)
			position.set(nativePosition)
	}, [timeMs, playing, active, foreground, position])
	useEffect(() => {
		running.set(playing)
		rate.set(speed)
		end.set((endTimeMs ?? Infinity) / 1000)
	}, [playing, speed, endTimeMs, running, rate, end])

	const frame = useFrameCallback((info) => {
		if (!running.value || !info.timeSincePreviousFrame) return
		position.set(
			Math.min(
				end.value,
				position.value + (info.timeSincePreviousFrame / 1000) * rate.value,
			),
		)
	}, false)

	useEffect(() => {
		frame.setActive(playing && active && foreground)

		return () => frame.setActive(false)
	}, [frame, playing, active, foreground])

	return position
}
