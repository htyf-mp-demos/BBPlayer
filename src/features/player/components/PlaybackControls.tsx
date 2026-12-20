import { useEffect, useId, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { ActivityIndicator, useTheme } from 'react-native-paper'
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg'

import controls from '../assets/controls.json'

type ControlName = keyof typeof controls

/** 播放已采样的原版矢量帧；每次按钮操作重播，播放/暂停可从当前帧反向过渡。 */
function ControlIcon({
	name,
	showPlay,
	signal,
	size,
	color,
}: {
	name: ControlName
	showPlay: boolean
	signal: number
	size: number
	color: string
}) {
	const animation = controls[name]

	const target =
		name === 'play-pause' && showPlay ? animation.last : animation.first

	const [frame, setFrame] = useState(target)
	const currentFrame = useRef(target)
	const initial = useRef(true)
	const clipId = useId()
	useEffect(() => {
		if (initial.current) {
			initial.current = false

			return
		}

		const from = name === 'play-pause' ? currentFrame.current : animation.first
		const to = name === 'play-pause' ? target : animation.last
		const speed = name === 'rewind-15' || name === 'fast-forward-15' ? 1 : 2
		const duration = ((Math.abs(to - from) / animation.fps) * 1000) / speed
		const start = Date.now()
		let request = 0

		const tick = () => {
			const progress = duration
				? Math.min(1, (Date.now() - start) / duration)
				: 1

			const next = Math.round(from + (to - from) * progress)
			currentFrame.current = next
			setFrame(next)

			if (progress < 1) request = requestAnimationFrame(tick)
		}

		tick()

		return () => cancelAnimationFrame(request)
	}, [name, target, signal, animation])
	const paths = animation.frames[frame - animation.first]

	return (
		<Svg
			width={size}
			height={size}
			viewBox={`0 0 ${animation.width} ${animation.height}`}
			pointerEvents='none'
		>
			<Defs>
				{paths.map((path) =>
					path.clip ? (
						<ClipPath
							key={path.id}
							id={`${clipId}-${path.id}`}
						>
							<Path
								d={path.clip.d}
								transform={path.clip.transform}
							/>
						</ClipPath>
					) : null,
				)}
			</Defs>
			{paths.map((path) => (
				<G
					key={path.id}
					clipPath={path.clip ? `url(#${clipId}-${path.id})` : undefined}
				>
					<Path
						d={path.d}
						transform={path.transform}
						opacity={path.opacity}
						stroke={path.strokeWidth ? color : 'none'}
						strokeWidth={path.strokeWidth}
						strokeLinecap='round'
						strokeLinejoin='round'
						fill={path.strokeWidth ? 'none' : color}
						fillRule={path.fillRule === 'evenodd' ? 'evenodd' : 'nonzero'}
					/>
				</G>
			))}
		</Svg>
	)
}

/** 原版主播放控件：保留按钮尺寸、动画速度和 300ms 缓冲提示延迟。 */
export function PlaybackControls({
	compact,
	podcast,
	showPlay,
	paused,
	loading,
	canSeek,
	marginTop,
	onToggle,
	onSkip,
}: {
	compact: boolean
	podcast: boolean
	showPlay: boolean
	paused: boolean
	loading: boolean
	canSeek: boolean
	marginTop?: number
	onToggle: () => void
	onSkip: (direction: -1 | 1) => void
}) {
	const { colors } = useTheme()
	const [spinner, setSpinner] = useState(false)
	const [displayPlay, setDisplayPlay] = useState(showPlay)
	const [previousSignal, setPreviousSignal] = useState(0)
	const [nextSignal, setNextSignal] = useState(0)
	useEffect(() => {
		if (!loading || paused) {
			setSpinner(false)

			return
		}

		const timer = setTimeout(() => setSpinner(true), 300)

		return () => clearTimeout(timer)
	}, [loading, paused])
	useEffect(() => {
		if (!showPlay) {
			setDisplayPlay(false)

			return
		}

		const timer = setTimeout(() => setDisplayPlay(true), 200)

		return () => clearTimeout(timer)
	}, [showPlay])
	const playSize = compact ? 80 : 96
	const sideSize = podcast ? (compact ? 56 : 64) : compact ? 40 : 46
	const sideIconSize = podcast ? ((compact ? 32 : 36) * 32) / 24 : sideSize

	return (
		<View
			style={[
				styles.row,
				{ gap: compact ? 24 : 40, marginTop: marginTop ?? (compact ? 8 : 24) },
			]}
		>
			{([-1, 0, 1] as const).map((direction) => {
				const name =
					direction === 0
						? 'play-pause'
						: podcast
							? direction < 0
								? 'rewind-15'
								: 'fast-forward-15'
							: direction < 0
								? 'skip-prev'
								: 'skip-next'

				const disabled = direction !== 0 && podcast && !canSeek
				const size = direction === 0 ? playSize : sideSize

				const label =
					direction === 0
						? displayPlay
							? '播放'
							: '暂停'
						: podcast
							? direction < 0
								? '后退 15 秒'
								: '前进 15 秒'
							: direction < 0
								? '上一首'
								: '下一首'

				return (
					<Pressable
						key={direction}
						testID={
							direction === 0
								? displayPlay
									? 'player-play'
									: 'player-pause'
								: podcast
									? direction < 0
										? 'player-rewind-15'
										: 'player-forward-15'
									: direction < 0
										? 'player-prev'
										: 'player-next'
						}
						accessibilityRole='button'
						accessibilityLabel={label}
						accessibilityState={{ disabled }}
						disabled={disabled}
						hitSlop={Math.max(0, (44 - size) / 2)}
						style={[
							styles.button,
							{
								width: size,
								height: size,
								borderRadius: size / 2,
								opacity: disabled ? 0.38 : 1,
							},
						]}
						onPress={() => {
							if (direction === 0) {
								setDisplayPlay(!displayPlay)
								onToggle()

								return
							}

							if (direction < 0) setPreviousSignal((value) => value + 1)
							else setNextSignal((value) => value + 1)
							onSkip(direction)
						}}
					>
						{direction === 0 && spinner ? (
							<ActivityIndicator
								accessibilityLabel='加载音频中'
								size={playSize * 0.6}
								color={colors.primary}
							/>
						) : (
							<ControlIcon
								key={name}
								name={name}
								showPlay={displayPlay}
								signal={
									direction === 0
										? 0
										: direction < 0
											? previousSignal
											: nextSignal
								}
								size={direction === 0 ? playSize : sideIconSize}
								color={
									direction === 0
										? colors.primary
										: disabled
											? colors.onSurfaceDisabled
											: colors.onSurfaceVariant
								}
							/>
						)}
					</Pressable>
				)
			})}
		</View>
	)
}

const styles = StyleSheet.create({
	row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
	button: {
		alignItems: 'center',
		justifyContent: 'center',
		overflow: 'hidden',
	},
})
