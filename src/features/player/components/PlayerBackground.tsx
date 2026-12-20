import { useIsFocused } from '@react-navigation/native'
import { memo, useEffect, useId, useState } from 'react'
import {
	AccessibilityInfo,
	AppState,
	StyleSheet,
	useColorScheme,
	View,
} from 'react-native'
import { useTheme } from 'react-native-paper'
import {
	cancelAnimation,
	createAnimatedComponent,
	Easing,
	useAnimatedProps,
	processColor,
	useFrameCallback,
	useReducedMotion,
	useSharedValue,
	withTiming,
	type SharedValue,
} from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Mask, Rect, Stop } from 'react-native-svg'
import { scheduleOnRN } from 'react-native-worklets'

import { playerBackgroundColor } from '../utils/backgroundColor'
import {
	getFluidBackgroundColors,
	gradientEndpoints,
	type FluidPalette,
} from '../utils/fluidColors'
import { getPlayerPalette } from '../utils/palette-native'
import { emitRuntimeEvent } from '../../../logs/events'

const AnimatedGradient = createAnimatedComponent(LinearGradient)
const FLOW_WRAP_MS = 180000

// Stop 是仅供 SVG 提取配置的虚拟节点，render() 返回 null，不能挂 Reanimated ref。
// 在真正的 LinearGradient 原生节点上更新 [offset, ARGB] 色标，与 SVG extractGradient 相同。
const ColorGradient = memo(function ColorGradient({
	id,
	width,
	height,
	elapsed,
	period,
	first,
	second,
	duration,
}: {
	id: string
	width: number
	height: number
	elapsed: SharedValue<number>
	period: number
	first: string
	second: string
	duration: number
}) {
	const start = useSharedValue(first)
	const end = useSharedValue(second)
	useEffect(() => {
		const easing = period ? Easing.inOut(Easing.quad) : Easing.out(Easing.quad)
		start.set(withTiming(first, { duration, easing }))
		end.set(withTiming(second, { duration, easing }))

		return () => {
			cancelAnimation(start)
			cancelAnimation(end)
		}
	}, [first, second, duration, period, start, end])

	const props = useAnimatedProps(() => ({
		...(period
			? gradientEndpoints(width, height, elapsed.value, period)
			: { x1: 0, y1: 0, x2: 0, y2: height }),
		gradient: [
			0,
			processColor(start.value) ?? 0,
			1,
			processColor(end.value) ?? 0,
		],
	}))

	return (
		<AnimatedGradient
			id={id}
			gradientUnits='userSpaceOnUse'
			animatedProps={props}
		>
			<Stop
				offset='0'
				stopColor={first}
			/>
			<Stop
				offset='1'
				stopColor={second}
			/>
		</AnimatedGradient>
	)
})

/**
 * 按原版 player.tsx / FluidBackground 的渐变、遮罩与时序绘制。
 * 仅以宿主 SVG 替代 Skia；缩图插值与 JPEG 转换、SVG 噪声仍有差异，保持待对齐。
 */
export function PlayerBackground({
	cover,
	style,
	playing,
}: {
	cover?: string
	style: 'fluid' | 'gradient'
	playing: boolean
}) {
	const { colors } = useTheme()
	const dark = useColorScheme() !== 'light'
	const focused = useIsFocused()
	const reducedMotionAtLaunch = useReducedMotion()
	const [reducedMotion, setReducedMotion] = useState(reducedMotionAtLaunch)

	const [foreground, setForeground] = useState(
		AppState.currentState === 'active',
	)

	const [palette, setPalette] = useState<FluidPalette>()
	const [size, setSize] = useState({ width: 0, height: 0 })
	const [easingFlow, setEasingFlow] = useState(false)
	const id = useId()
	const elapsed = useSharedValue(0)
	const pending = useSharedValue(0)
	const speed = useSharedValue(playing ? 1 : 0)
	const uri = cover?.startsWith('//') ? `https:${cover}` : cover

	useEffect(() => {
		elapsed.set(Date.now() % FLOW_WRAP_MS)
	}, [elapsed])

	useEffect(() => {
		let changed = false

		const app = AppState.addEventListener('change', (value) =>
			setForeground(value === 'active'),
		)

		const motion = AccessibilityInfo.addEventListener(
			'reduceMotionChanged',
			(value) => {
				changed = true
				setReducedMotion(value)
			},
		)

		void AccessibilityInfo.isReduceMotionEnabled().then(
			(value) => {
				if (!changed) setReducedMotion(value)
			},
			() => {},
		)

		return () => {
			changed = true
			app.remove()
			motion.remove()
		}
	}, [])

	useEffect(() => {
		if (!uri || !foreground) return
		let active = true
		const controller = new AbortController()
		// 切歌时保留已有配色，避免先闪紫色；旧封面完成后不能覆盖当前曲目。
		void getPlayerPalette(uri, controller.signal).then(
			(result) => {
				if (active) setPalette(result)
			},
			() => { if (active && !controller.signal.aborted) emitRuntimeEvent('warning', 'player.cover.failed') },
		)

		return () => {
			active = false
			controller.abort()
		}
	}, [uri, foreground, colors.background])

	const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
		const delta = pending.value + (timeSincePreviousFrame ?? 0)

		if (delta < 45) {
			pending.set(delta)

			return
		}

		pending.set(0)
		elapsed.set((elapsed.value + delta * speed.value) % FLOW_WRAP_MS)
	}, false)

	useEffect(() => {
		const config = { duration: 600, easing: Easing.inOut(Easing.quad) }

		if (!playing) {
			setEasingFlow(true)
			speed.set(
				withTiming(0, config, (finished) => {
					if (finished) scheduleOnRN(setEasingFlow, false)
				}),
			)
		} else speed.set(withTiming(1, config))

		return () => cancelAnimation(speed)
	}, [playing, speed])

	useEffect(() => {
		frame.setActive(
			style === 'fluid' &&
				size.width > 0 &&
				size.height > 0 &&
				foreground &&
				focused &&
				!reducedMotion &&
				(playing || easingFlow),
		)

		return () => frame.setActive(false)
	}, [
		frame,
		style,
		size.width,
		size.height,
		foreground,
		focused,
		reducedMotion,
		playing,
		easingFlow,
	])

	const fluid = getFluidBackgroundColors(palette, {
		fallbackColor: colors.background,
		colorScheme: dark ? 'dark' : 'light',
	})

	const colorDuration =
		playing && foreground && focused && !reducedMotion ? 800 : 0

	const topColor = playerBackgroundColor(palette, dark, colors.background)
	const maskProps = useMaskProps(size.width, size.height, elapsed)

	return (
		<View
			pointerEvents='none'
			accessible={false}
			accessibilityElementsHidden
			importantForAccessibility='no-hide-descendants'
			testID='player-background'
			style={[
				StyleSheet.absoluteFill,
				{ backgroundColor: colors.background, overflow: 'hidden' },
			]}
			onLayout={({ nativeEvent: { layout } }) =>
				setSize((previous) =>
					previous.width === layout.width && previous.height === layout.height
						? previous
						: { width: layout.width, height: layout.height },
				)
			}
		>
			{size.width > 0 && size.height > 0 ? (
				<Svg
					width={size.width}
					height={size.height}
				>
					<Defs>
						{style === 'fluid' ? (
							<>
								<ColorGradient
									id={`${id}-a`}
									{...size}
									elapsed={elapsed}
									period={60000}
									first={fluid[0]}
									second={fluid[1]}
									duration={colorDuration}
								/>
								<ColorGradient
									id={`${id}-b`}
									{...size}
									elapsed={elapsed}
									period={-36000}
									first={fluid[2]}
									second={fluid[3]}
									duration={colorDuration}
								/>
								<AnimatedGradient
									id={`${id}-mask-gradient`}
									gradientUnits='userSpaceOnUse'
									animatedProps={maskProps}
								>
									<Stop
										offset='0'
										stopColor='white'
										stopOpacity={1}
									/>
									<Stop
										offset='1'
										stopColor='white'
										stopOpacity={0}
									/>
								</AnimatedGradient>
								<Mask
									id={`${id}-mask`}
									x={0}
									y={0}
									width={size.width}
									height={size.height}
									maskUnits='userSpaceOnUse'
									maskType='alpha'
								>
									<Rect
										width={size.width}
										height={size.height}
										fill={`url(#${id}-mask-gradient)`}
									/>
								</Mask>
							</>
						) : (
							<ColorGradient
								id={`${id}-ordinary`}
								{...size}
								elapsed={elapsed}
								period={0}
								first={topColor}
								second={colors.background}
								duration={foreground && focused ? 400 : 0}
							/>
						)}
						<LinearGradient
							id={`${id}-scrim`}
							x1={0}
							y1={0}
							x2={0}
							y2={size.height * 0.5}
							gradientUnits='userSpaceOnUse'
						>
							<Stop
								offset='0'
								stopColor={dark ? 'black' : 'white'}
								stopOpacity={0.4}
							/>
							<Stop
								offset='1'
								stopColor={dark ? 'black' : 'white'}
								stopOpacity={0}
							/>
						</LinearGradient>
					</Defs>
					<Rect
						width={size.width}
						height={size.height}
						fill={`url(#${id}-${style === 'fluid' ? 'a' : 'ordinary'})`}
					/>
					{style === 'fluid' ? (
						<Rect
							width={size.width}
							height={size.height}
							fill={`url(#${id}-b)`}
							mask={`url(#${id}-mask)`}
						/>
					) : null}
					<Rect
						width={size.width}
						height={size.height}
						fill={`url(#${id}-scrim)`}
					/>
				</Svg>
			) : null}
		</View>
	)
}

function useMaskProps(
	width: number,
	height: number,
	elapsed: SharedValue<number>,
) {
	return useAnimatedProps(() =>
		gradientEndpoints(width, height, elapsed.value, 45000),
	)
}
