import type { LyricLine } from '@bbplayer/splash'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import {
	Pressable,
	StyleSheet,
	View,
	useWindowDimensions,
	type ScrollViewInstance,
} from 'react-native'
import Animated, { useSharedValue } from 'react-native-reanimated'

import {
	ModernLyricLineItem,
	OldSchoolLyricLineItem,
} from '../../../../../github/BBPlayer/apps/mobile/src/features/player/components/lyrics/LyricLineItem'

import { LyricMask } from './LyricMask'
import { activeLyricIndex } from './timeline'
import { useLyricClock } from './useLyricClock'

/** 原版歌词行直接复用；仅将 Orpheus 事件与 seek 适配为小程序播放器输入。 */
export function LyricTimeline({
	lines,
	timeMs,
	onSeek,
	verbatim = true,
	oldSchool = false,
	bottomFadeHeight = 60,
	onPressBackground,
	preferredType = 'translation',
	playing = false,
	speed = 1,
	active = true,
	disabled = false,
	endTimeMs,
}: {
	lines: LyricLine[]
	timeMs: number
	onSeek: (timeMs: number) => void
	verbatim?: boolean
	oldSchool?: boolean
	bottomFadeHeight?: number
	onPressBackground?: () => void
	preferredType?: 'translation' | 'romaji'
	playing?: boolean
	speed?: number
	active?: boolean
	disabled?: boolean
	endTimeMs?: number
}) {
	const window = useWindowDimensions()
	const currentTime = useLyricClock(timeMs, playing, speed, active, endTimeMs)
	const index = activeLyricIndex(lines, timeMs)
	const highlighted = useSharedValue(Math.max(0, index))
	const activeIndex = useRef(index)
	const visible = useRef(active)
	const scroll = useRef<ScrollViewInstance>(null)
	const positions = useRef<Record<number, number>>({})
	const manual = useRef(false)
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

	useLayoutEffect(() => {
		activeIndex.current = index
		visible.current = active
	}, [index, active])

	const scrollToIndex = useCallback(
		(target: number) => {
			const y = positions.current[target]

			if (y !== undefined)
				scroll.current?.scrollTo({
					y: Math.max(0, y - window.height * 0.15),
					animated: true,
				})
		},
		[window.height],
	)

	const follow = useCallback(() => {
		if (visible.current && !manual.current) scrollToIndex(activeIndex.current)
	}, [scrollToIndex])

	useEffect(() => {
		if (!active) return
		highlighted.set(Math.max(0, index))
		follow()
	}, [index, active, highlighted, follow])
	useEffect(
		() => () => {
			if (timer.current) clearTimeout(timer.current)
		},
		[],
	)

	const startScroll = () => {
		if (timer.current) clearTimeout(timer.current)
		timer.current = null
		manual.current = true
	}

	const endScroll = () => {
		if (timer.current) clearTimeout(timer.current)
		timer.current = setTimeout(() => {
			timer.current = null
			manual.current = false
			follow()
		}, 2000)
	}

	const seek = (target: number) => {
		if (!lines[target]) return

		if (timer.current) clearTimeout(timer.current)
		timer.current = null
		manual.current = false
		highlighted.set(target)
		onSeek(lines[target].startTime)

		if (active) scrollToIndex(target)
	}

	const Line = oldSchool ? OldSchoolLyricLineItem : ModernLyricLineItem

	return (
		<LyricMask
			bottomFadeHeight={bottomFadeHeight}
			disabled={disabled}
		>
			<Animated.ScrollView
				ref={scroll}
				nestedScrollEnabled
				style={styles.fill}
				contentContainerStyle={{
					justifyContent: 'center',
					paddingTop: window.height * 0.04,
				}}
				showsVerticalScrollIndicator={false}
				scrollEventThrottle={30}
				onScrollBeginDrag={startScroll}
				onScrollEndDrag={endScroll}
				onContentSizeChange={follow}
			>
				{lines.map((line, row) => (
					<View
						// oxlint-disable-next-line react/no-array-index-key -- 原版允许重复时间与文本，曲目由外层 key 隔离，行序号区分同时间歌词。
						key={`${row}_${line.startTime}`}
						onLayout={(event) => {
							positions.current[row] = event.nativeEvent.layout.y

							if (row === activeIndex.current) follow()
						}}
					>
						<Line
							item={line}
							currentHighlightIndex={highlighted}
							index={row}
							currentTime={currentTime}
							jumpToThisLyric={seek}
							onPressBackground={onPressBackground}
							enableVerbatimLyrics={verbatim}
							preferredLyricType={preferredType}
						/>
					</View>
				))}
				<Pressable
					accessibilityRole={onPressBackground ? 'button' : undefined}
					accessibilityLabel={onPressBackground ? '返回播放器' : undefined}
					onPress={onPressBackground}
					style={{ height: window.height / 2 }}
				/>
			</Animated.ScrollView>
		</LyricMask>
	)
}

const styles = StyleSheet.create({ fill: { flex: 1, width: '100%' } })
