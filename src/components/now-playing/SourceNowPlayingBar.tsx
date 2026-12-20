import { useEffect } from 'react'
import {
	AppState,
	Image,
	Platform,
	Pressable,
	StyleSheet,
	View,
	useWindowDimensions,
} from 'react-native'
import {
	Directions,
	GestureDetector,
	Touchable,
	useCompetingGestures,
	useFlingGesture,
	usePanGesture,
	useTapGesture,
} from 'react-native-gesture-handler'
import { ActivityIndicator, Icon, Text, useTheme } from 'react-native-paper'
import Animated, {
	Easing,
	useAnimatedStyle,
	useFrameCallback,
	useReducedMotion,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'

import { resolveArtworkUri } from '../common/SourceArtwork'

import { contextClick } from './contextClick'

interface BarTrack {
	title?: string | null
	author?: string | null
	cover?: string
}

/** 原版 NowPlayingBar 的 UI；Orpheus、Expo Router 与 EaseView 边界适配至宿主。 */
export function SourceNowPlayingBar({
	current,
	previous,
	next,
	playing,
	buffering,
	position,
	duration,
	speed,
	variant,
	pureWhite,
	backgroundColor,
	bottomTabBarHeight,
	railWidth,
	onOpen,
	onToggle,
	onQueue,
	onPrevious,
	onNext,
}: {
	current: BarTrack
	previous?: BarTrack
	next?: BarTrack
	playing: boolean
	buffering: boolean
	position: number
	duration: number
	speed: number
	variant: 'bottom' | 'float'
	pureWhite: boolean
	backgroundColor?: string
	bottomTabBarHeight: number
	railWidth: number
	onOpen: () => void
	onToggle: () => void
	onQueue: () => void
	onPrevious: () => void
	onNext: () => void
}) {
	const { colors } = useTheme()
	const insets = useSafeAreaInsets()
	const { width } = useWindowDimensions()
	const reducedMotion = useReducedMotion()
	const isDocked = variant === 'bottom' && Platform.OS !== 'ios'

	const bottomMargin = isDocked
		? bottomTabBarHeight
		: Math.max(bottomTabBarHeight, insets.bottom) + 10

	const bottomPadding = isDocked && bottomTabBarHeight === 0 ? insets.bottom : 0
	const translation = useSharedValue(-bottomMargin)
	const dragOffset = useSharedValue(0)
	const hapticFired = useSharedValue(0)
	const hasPrevious = useSharedValue(!!previous)
	const hasNext = useSharedValue(!!next)
	const progress = useSharedValue(position)
	const progressDuration = useSharedValue(duration)
	const progressPlaying = useSharedValue(playing && !buffering)
	const progressSpeed = useSharedValue(speed)
	const active = useSharedValue(AppState.currentState === 'active')
	const progressWidth = useSharedValue(0)

	useEffect(() => {
		translation.set(
			withTiming(-bottomMargin, {
				duration: reducedMotion ? 0 : 240,
				easing: Easing.out(Easing.quad),
			}),
		)
	}, [bottomMargin, reducedMotion, translation])

	useEffect(() => {
		hasPrevious.set(!!previous)
		hasNext.set(!!next)
	}, [previous, next, hasPrevious, hasNext])

	useEffect(() => {
		progressDuration.set(duration)
		progressPlaying.set(playing && !buffering)
		progressSpeed.set(speed)

		if (Math.abs(progress.value - position) > 0.05 || !playing || !active.value)
			progress.set(position)
	}, [
		position,
		duration,
		playing,
		buffering,
		speed,
		active,
		progress,
		progressDuration,
		progressPlaying,
		progressSpeed,
	])

	useEffect(() => {
		const subscription = AppState.addEventListener('change', (state) => {
			active.set(state === 'active')
		})

		return () => subscription.remove()
	}, [active])

	useFrameCallback((frame) => {
		'worklet'

		if (
			!active.value ||
			!progressPlaying.value ||
			!frame.timeSincePreviousFrame
		)
			return

		progress.set(
			Math.min(
				progressDuration.value || Infinity,
				progress.value +
					(frame.timeSincePreviousFrame / 1000) * progressSpeed.value,
			),
		)
	})

	const outerStyle = useAnimatedStyle(() => ({
		transform: [{ translateY: translation.value }],
	}))

	const normalOpacity = useAnimatedStyle(() => ({
		opacity: 1 - Math.min(Math.abs(dragOffset.value) / 40, 1),
	}))

	const previousOpacity = useAnimatedStyle(() => ({
		opacity: Math.min(Math.max(dragOffset.value / 40, 0), 1),
	}))

	const nextOpacity = useAnimatedStyle(() => ({
		opacity: Math.min(Math.max(-dragOffset.value / 40, 0), 1),
	}))

	const progressStyle = useAnimatedStyle(() => ({
		transform: [
			{
				translateX:
					(Math.min(progress.value / Math.max(progressDuration.value, 1), 1) -
						1) *
					progressWidth.value,
			},
		],
	}))

	const fling = useFlingGesture({
		direction: Directions.UP,
		onActivate: () => {
			scheduleOnRN(onOpen)
		},
	})

	const pan = usePanGesture({
		activeOffsetX: [-10, 10],
		failOffsetY: [-20, 20],
		onUpdate: (event) => {
			'worklet'

			if (
				(event.translationX > 0 && !hasPrevious.value) ||
				(event.translationX < 0 && !hasNext.value)
			)
				return

			dragOffset.set(event.translationX)

			if (
				event.translationX > 80 &&
				hapticFired.value !== 1 &&
				hasPrevious.value
			) {
				hapticFired.set(1)
				scheduleOnRN(contextClick)
			} else if (
				event.translationX < -80 &&
				hapticFired.value !== -1 &&
				hasNext.value
			) {
				hapticFired.set(-1)
				scheduleOnRN(contextClick)
			}
		},
		onDeactivate: (event) => {
			'worklet'

			if (!event.canceled) {
				if (dragOffset.value > 80 && hasPrevious.value) scheduleOnRN(onPrevious)
				else if (dragOffset.value < -80 && hasNext.value) scheduleOnRN(onNext)
			}

			dragOffset.set(withTiming(0))
			hapticFired.set(0)
		},
	})

	const tap = useTapGesture({
		onDeactivate: (event) => {
			if (!event.canceled) scheduleOnRN(onOpen)
		},
	})

	const gesture = useCompetingGestures(fling, pan, tap)

	return (
		<Animated.View
			pointerEvents='box-none'
			style={[
				styles.container,
				outerStyle,
				{ paddingLeft: insets.left + railWidth, paddingRight: insets.right },
			]}
		>
			<GestureDetector gesture={gesture}>
				<View
					testID='now-playing-bar'
					style={[
						variant === 'bottom' ? styles.bottom : styles.float,
						{
							width:
								width -
								insets.left -
								insets.right -
								railWidth -
								(variant === 'bottom' ? 0 : 40),
							backgroundColor: pureWhite
								? colors.background
								: (backgroundColor ?? colors.elevation.level2),
							borderColor: colors.outlineVariant,
							borderWidth: pureWhite ? StyleSheet.hairlineWidth : 0,
							paddingBottom: bottomPadding,
							height: variant === 'bottom' ? 70 + bottomPadding : 48,
						},
					]}
				>
					<View
						style={[styles.content, Platform.OS === 'ios' && { zIndex: 2 }]}
					>
						<Pressable
							pointerEvents='none'
							style={styles.opener}
							testID='now-playing-open-player'
							accessibilityRole='button'
							accessibilityLabel='打开播放器'
							accessibilityHint='左右滑动切换歌曲，上滑打开播放器'
							onPress={onOpen}
							accessibilityActions={[
								{ name: 'increment', label: '下一首' },
								{ name: 'decrement', label: '上一首' },
							]}
							onAccessibilityAction={(event) => {
								if (event.nativeEvent.actionName === 'increment' && next)
									onNext()
								else if (
									event.nativeEvent.actionName === 'decrement' &&
									previous
								)
									onPrevious()
							}}
						>
							<Image
								source={{ uri: resolveArtworkUri(current.cover, 200) }}
								style={[
									styles.image,
									{
										borderColor: colors.primary,
										borderRadius: variant === 'bottom' ? 12 : 24,
									},
									Platform.OS === 'ios' && {
										backgroundColor: colors.surfaceVariant,
									},
								]}
							/>
							<View style={styles.text}>
								<Animated.View
									pointerEvents='none'
									style={[normalOpacity, styles.normalText]}
								>
									<Text
										variant='titleSmall'
										numberOfLines={1}
										style={{ color: colors.onSurface }}
									>
										{current.title ?? '未知曲目'}
									</Text>
									<Text
										variant='bodySmall'
										numberOfLines={1}
										style={{ color: colors.onSurfaceVariant }}
									>
										{current.author ?? '未知'}
									</Text>
								</Animated.View>
								<Animated.View
									pointerEvents='none'
									style={[
										previousOpacity,
										StyleSheet.absoluteFill,
										styles.indicatorText,
									]}
								>
									<Text
										variant='titleSmall'
										numberOfLines={1}
										style={{ color: colors.onSurface, fontWeight: 'bold' }}
									>
										上一首
									</Text>
									<Text
										variant='bodySmall'
										numberOfLines={1}
										style={{ color: colors.onSurfaceVariant }}
									>
										{previous?.title ?? ''}
									</Text>
								</Animated.View>
								<Animated.View
									pointerEvents='none'
									style={[
										nextOpacity,
										StyleSheet.absoluteFill,
										styles.indicatorText,
									]}
								>
									<Text
										variant='titleSmall'
										numberOfLines={1}
										style={{ color: colors.onSurface, fontWeight: 'bold' }}
									>
										下一首
									</Text>
									<Text
										variant='bodySmall'
										numberOfLines={1}
										style={{ color: colors.onSurfaceVariant }}
									>
										{next?.title ?? ''}
									</Text>
								</Animated.View>
							</View>
						</Pressable>
						<View style={styles.controls}>
							<Touchable
								style={styles.control}
								testID='now-playing-play-pause'
								accessibilityRole='button'
								accessibilityLabel={playing ? '暂停' : '播放'}
								onPress={() => {
									contextClick()
									onToggle()
								}}
							>
								{buffering ? (
									<ActivityIndicator size='small' />
								) : (
									<Icon
										source={playing ? 'pause' : 'play'}
										size={24}
										color={colors.onSurface}
									/>
								)}
							</Touchable>
							<Touchable
								style={styles.control}
								hitSlop={2}
								testID='now-playing-open-queue'
								accessibilityRole='button'
								accessibilityLabel='打开播放队列'
								onPress={onQueue}
							>
								<Icon
									source='format-list-bulleted'
									size={20}
									color={colors.onSurface}
								/>
							</Touchable>
						</View>
					</View>
					<View
						pointerEvents='none'
						style={[
							styles.progressContainer,
							variant === 'bottom'
								? { left: 0, right: 0, bottom: bottomPadding }
								: { width: '88%', left: 26, right: 0 },
						]}
					>
						<View
							onLayout={(event) => {
								progressWidth.set(event.nativeEvent.layout.width)
							}}
							style={styles.progressTrack}
						>
							<Animated.View
								style={[
									styles.progress,
									progressStyle,
									{ backgroundColor: colors.primary },
								]}
							/>
						</View>
					</View>
				</View>
			</GestureDetector>
		</Animated.View>
	)
}

const styles = StyleSheet.create({
	container: {
		position: 'absolute',
		left: 0,
		right: 0,
		bottom: 0,
		alignItems: 'center',
	},
	bottom: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		borderTopLeftRadius: 24,
		borderTopRightRadius: 24,
		paddingHorizontal: 20,
		position: 'relative',
		height: 70,
	},
	float: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 24,
		marginHorizontal: 20,
		position: 'relative',
		height: 48,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 3 },
		shadowOpacity: 0.29,
		shadowRadius: 4.65,
		elevation: 7,
	},
	content: { flexDirection: 'row', alignItems: 'center' },
	opener: { flex: 1, flexDirection: 'row', alignItems: 'center' },
	image: { height: 48, width: 48, borderWidth: 1, zIndex: 2 },
	text: {
		marginLeft: 12,
		flex: 1,
		justifyContent: 'center',
		marginRight: 8,
		position: 'relative',
	},
	normalText: { flex: 1, justifyContent: 'center' },
	indicatorText: { justifyContent: 'center' },
	controls: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
	control: { borderRadius: 99999, padding: 10 },
	progressContainer: {
		alignSelf: 'center',
		position: 'absolute',
		bottom: 0,
		zIndex: 1,
	},
	progressTrack: {
		height: 2,
		overflow: 'hidden',
		position: 'relative',
		width: '100%',
	},
	progress: {
		height: 2,
		position: 'absolute',
		left: 0,
		top: 0,
		bottom: 0,
		right: 0,
	},
})
