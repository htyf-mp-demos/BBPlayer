import { useCallback, useEffect, useState } from 'react'
import { AppState, Image, StyleSheet, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import { Text, useTheme } from 'react-native-paper'
import Animated, {
	createAnimatedComponent,
	Easing,
	useAnimatedProps,
	useAnimatedStyle,
	useDerivedValue,
	useFrameCallback,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'
import { scheduleOnRN } from 'react-native-worklets'

import { sliderThumbForDirection } from '../../../theme/assets'
import type { SuitSliderThumb } from '../../../theme/native'
import {
	formatDurationToHHMMSS,
	sliderFraction,
	sliderGeometry,
} from '../utils/sliderGeometry'

const AnimatedPath = createAnimatedComponent(Path)
const AnimatedCircle = createAnimatedComponent(Circle)

/** 复用原版 iOS PlainSlider 几何与 PlayerSlider 参数，以宿主已有 SVG 代替 Skia。 */
export function PlayerSlider({
	position,
	duration,
	playing,
	speed,
	podcast,
	pureWhite,
	markers,
	chapterTitle,
	thumb,
	trackKey,
	showChapterTitle = true,
	onScrub,
	onSeek,
	onSeeking,
}: {
	position: number
	duration: number
	playing: boolean
	speed: number
	podcast: boolean
	pureWhite: boolean
	markers: number[]
	chapterTitle: string
	thumb: SuitSliderThumb
	trackKey: string
	showChapterTitle?: boolean
	onScrub: (time: number | null) => void
	onSeek: (time: number) => void
	onSeeking: (value: boolean) => void
}) {
	const { colors } = useTheme()
	const width = useSharedValue(0)
	const progress = useSharedValue(position)
	const total = useSharedValue(duration)
	const active = useSharedValue(playing)
	const rate = useSharedValue(speed)
	const foreground = useSharedValue(AppState.currentState === 'active')
	const dragging = useSharedValue(false)
	const dragX = useSharedValue(0)
	const previousX = useSharedValue(0)
	const activated = useSharedValue(false)
	const waveHeight = useSharedValue(playing ? 6 : 0)
	const velocity = useSharedValue(playing ? 15 : 0)
	const thickness = useSharedValue(3)
	const spread = useSharedValue(0)
	const shift = useSharedValue(0)
	const [isDragging, setIsDragging] = useState(false)
	const [direction, setDirection] = useState<'left' | 'right' | null>(null)
	const canSeek = Number.isFinite(duration) && duration > 0

	const skin = !pureWhite
		? sliderThumbForDirection(thumb, direction)
		: undefined

	const hasSkin = !pureWhite && !!thumb.normal
	const thumbWidth = hasSkin ? 20 : 16
	useEffect(() => {
		if (!dragging.value) progress.set(position)
	}, [position, progress, dragging])
	useEffect(() => {
		total.set(duration)
		active.set(playing)
		rate.set(speed)
	}, [duration, playing, speed, total, active, rate])
	useEffect(() => {
		const sub = AppState.addEventListener('change', (state) => {
			foreground.set(state === 'active')
		})

		return () => sub.remove()
	}, [foreground])
	useEffect(() => {
		spread.set(
			withTiming(1, { duration: 6000, easing: Easing.out(Easing.quad) }),
		)
	}, [spread])
	useEffect(() => {
		waveHeight.set(
			withTiming(playing && !isDragging ? 6 : 0, {
				duration: isDragging ? 100 : 300,
			}),
		)
		velocity.set(
			withTiming(playing ? 15 : 0, { duration: playing ? 150 : 100 }),
		)
		thickness.set(withTiming(isDragging ? 12 : 3, { duration: 200 }))
	}, [playing, isDragging, waveHeight, velocity, thickness])

	const clearDrag = useCallback(() => {
		setIsDragging(false)
		setDirection(null)
		onSeeking(false)
		onScrub(null)
	}, [onSeeking, onScrub])

	useEffect(() => {
		dragging.set(false)
		clearDrag()
	}, [trackKey, dragging, clearDrag])
	useEffect(
		() => () => {
			onSeeking(false)
		},
		[onSeeking],
	)
	useFrameCallback((frame) => {
		if (!foreground.value) return
		const delta = (frame.timeSincePreviousFrame ?? 0) / 1000

		if (active.value && !dragging.value)
			progress.set(
				Math.min(total.value || Infinity, progress.value + delta * rate.value),
			)

		if (waveHeight.value !== 0 && velocity.value !== 0)
			shift.set(shift.value - velocity.value * delta)
	})

	const fraction = useDerivedValue(() =>
		dragging.value
			? sliderFraction(dragX.value, width.value, podcast)
			: Math.min(1, Math.max(0, progress.value / (total.value || 1))),
	)

	const geometry = useDerivedValue(() =>
		sliderGeometry(
			width.value * (podcast ? 1 : 0.9),
			28,
			fraction.value,
			thumbWidth,
			thickness.value,
			waveHeight.value,
			spread.value,
			shift.value,
		),
	)

	const activeProps = useAnimatedProps(() => ({
		d: geometry.value.active,
		strokeWidth: thickness.value,
	}))

	const inactiveProps = useAnimatedProps(() => ({
		d: geometry.value.inactive,
		strokeWidth: thickness.value,
	}))

	const stopProps = useAnimatedProps(() => ({
		cx: geometry.value.stopX,
		r: geometry.value.stopRadius,
	}))

	const thumbStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateX: geometry.value.thumbX },
			{ scale: dragging.value && !hasSkin ? 1.25 : 1 },
		],
	}))

	const markerStyle = useAnimatedStyle(() => ({
		transform: [
			{
				scaleY: withTiming(dragging.value ? 1 : 0, {
					duration: dragging.value ? 180 : 120,
				}),
			},
		],
	}))

	const start = useCallback(() => {
		setIsDragging(true)
		onSeeking(true)
	}, [onSeeking])

	const finish = useCallback(
		(time: number, canceled: boolean) => {
			if (!canceled) onSeek(time)
			clearDrag()
		},
		[onSeek, clearDrag],
	)

	const gesture = usePanGesture({
		enabled: canSeek,
		minDistance: 0,
		hitSlop: { vertical: 10 },
		onBegin: (event) => {
			activated.set(false)
			dragging.set(true)
			previousX.set(event.x)
			dragX.set(event.x)
			scheduleOnRN(start)
			scheduleOnRN(
				onScrub,
				sliderFraction(event.x, width.value, podcast) * total.value,
			)
		},
		onActivate: () => {
			activated.set(true)
		},
		onUpdate: (event) => {
			if (event.x !== previousX.value)
				scheduleOnRN(setDirection, event.x < previousX.value ? 'left' : 'right')
			previousX.set(event.x)
			dragX.set(event.x)
			scheduleOnRN(
				onScrub,
				sliderFraction(event.x, width.value, podcast) * total.value,
			)
		},
		onFinalize: (event) => {
			const time = sliderFraction(event.x, width.value, podcast) * total.value
			const canceled = event.canceled && activated.value

			if (!canceled) progress.set(time)
			dragging.set(false)
			scheduleOnRN(finish, time, canceled)
		},
	})

	const visiblePosition = Math.max(0, Math.floor(position))

	return (
		<View style={styles.root}>
			{podcast && showChapterTitle ? (
				<Text
					numberOfLines={1}
					style={[styles.chapter, { color: colors.onSurfaceVariant }]}
				>
					{chapterTitle || ' '}
				</Text>
			) : null}
			<GestureDetector gesture={gesture}>
				<View
					accessible
					accessibilityRole='adjustable'
					accessibilityLabel='播放进度'
					accessibilityState={{ disabled: !canSeek }}
					accessibilityValue={{
						min: 0,
						max: duration || 1,
						now: position,
						text: formatDurationToHHMMSS(visiblePosition),
					}}
					accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
					onAccessibilityAction={(event) => {
						if (canSeek)
							onSeek(
								Math.max(
									0,
									Math.min(
										duration,
										position +
											(event.nativeEvent.actionName === 'increment' ? 10 : -10),
									),
								),
							)
					}}
					onLayout={(event) => {
						width.set(event.nativeEvent.layout.width)
					}}
				>
					<View
						style={[styles.track, { width: podcast ? '100%' : '90%' }]}
						pointerEvents='none'
					>
						<Svg
							width='100%'
							height={28}
						>
							<AnimatedPath
								animatedProps={inactiveProps}
								fill='none'
								stroke={
									pureWhite ? colors.outlineVariant : colors.surfaceVariant
								}
								strokeLinecap='round'
							/>
							<AnimatedPath
								animatedProps={activeProps}
								fill='none'
								stroke={colors.primary}
								strokeLinecap='round'
								strokeLinejoin='round'
							/>
							<AnimatedCircle
								animatedProps={stopProps}
								cy={14}
								fill={colors.primary}
							/>
						</Svg>
						{markers.length ? (
							<Animated.View style={[StyleSheet.absoluteFill, markerStyle]}>
								{markers.map((marker) => (
									<View
										key={marker}
										style={[
											styles.marker,
											{
												left: `${marker * 100}%`,
												backgroundColor: colors.onSurface,
											},
										]}
									/>
								))}
							</Animated.View>
						) : null}
						<Animated.View
							style={[
								styles.thumb,
								{
									width: thumbWidth,
									height: thumbWidth,
									borderRadius: thumbWidth / 2,
									backgroundColor: hasSkin ? undefined : colors.primary,
								},
								thumbStyle,
							]}
						>
							{skin ? (
								<Image
									source={{ uri: skin }}
									resizeMode='contain'
									style={{ width: thumbWidth, height: thumbWidth }}
								/>
							) : null}
						</Animated.View>
					</View>
				</View>
			</GestureDetector>
			<View style={[styles.time, { width: podcast ? '100%' : '90%' }]}>
				<Text
					testID='player-elapsed-time'
					variant='bodySmall'
					style={{ color: colors.onSurfaceVariant }}
				>
					{formatDurationToHHMMSS(visiblePosition)}
				</Text>
				<Text
					variant='bodySmall'
					style={{ color: colors.onSurfaceVariant }}
				>
					{formatDurationToHHMMSS(Math.max(0, Math.floor(duration)))}
				</Text>
			</View>
		</View>
	)
}

const styles = StyleSheet.create({
	root: { width: '100%', justifyContent: 'center' },
	chapter: { height: 24, textAlign: 'center', marginBottom: 8 },
	track: {
		height: 28,
		minHeight: 28,
		alignSelf: 'center',
		justifyContent: 'center',
	},
	thumb: { position: 'absolute', left: 0 },
	marker: {
		position: 'absolute',
		top: '50%',
		width: 2,
		height: 12,
		marginLeft: -1,
		marginTop: -6,
	},
	time: {
		marginTop: 4,
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignSelf: 'center',
	},
})
