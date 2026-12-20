import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react'
import { Image, StyleSheet } from 'react-native'
import Animated, {
	cancelAnimation,
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated'

import { mediaHeaders } from '../../../bilibili'

/**
 * 用两个始终挂载的图片层对应原版 expo-image 的 300ms 交叉淡入。
 * 新图解码前保留已加载图片；旧请求回调不能覆盖新来源，切换/卸载取消动画。
 */
export function FadingCover({
	uri,
	onReady,
	onFailure,
}: {
	uri?: string
	onReady: (uri: string) => void
	onFailure: (uri: string) => void
}) {
	const target = useRef(uri)
	useLayoutEffect(() => {
		target.current = uri
	}, [uri])
	const front = useRef<0 | 1 | null>(null)
	const [frontSlot, setFrontSlot] = useState<0 | 1 | null>(null)

	const [sources, setSources] = useState<
		[string | undefined, string | undefined]
	>([uri, undefined])

	const sourceRef = useRef(sources)
	useLayoutEffect(() => {
		sourceRef.current = sources
	}, [sources])

	const loaded = useRef<[string | undefined, string | undefined]>([
		undefined,
		undefined,
	])

	const first = useSharedValue(0)
	const second = useSharedValue(0)
	const firstStyle = useAnimatedStyle(() => ({ opacity: first.value }))
	const secondStyle = useAnimatedStyle(() => ({ opacity: second.value }))

	const ready = useCallback(
		(slot: 0 | 1, source: string) => {
			if (target.current !== source || front.current === slot) return
			front.current = slot
			setFrontSlot(slot)
			const opacity = slot === 0 ? first : second
			opacity.set(0)
			opacity.set(withTiming(1, { duration: 300 }))
			onReady(source)
		},
		[first, second, onReady],
	)

	useEffect(() => {
		cancelAnimation(first)
		cancelAnimation(second)
		first.set(front.current === 0 ? 1 : 0)
		second.set(front.current === 1 ? 1 : 0)

		if (!uri) {
			front.current = null
			setFrontSlot(null)
			setSources([undefined, undefined])
			first.set(0)
			second.set(0)

			return
		}

		const slot = front.current === 0 ? 1 : 0

		if (sourceRef.current[slot] === uri && loaded.current[slot] === uri)
			ready(slot, uri)
		setSources((previous) => {
			if (previous[front.current ?? slot] === uri) return previous

			return slot === 0 ? [uri, previous[1]] : [previous[0], uri]
		})

		return () => {
			cancelAnimation(first)
			cancelAnimation(second)
		}
	}, [uri, first, second, ready])

	return (
		<>
			{[
				{ key: 'first-cover', index: 0, source: sources[0] },
				{ key: 'second-cover', index: 1, source: sources[1] },
			].map(({ key, index, source }) => (
				<Animated.View
					key={key}
					pointerEvents='none'
					style={[
						StyleSheet.absoluteFill,
						index === 0 ? firstStyle : secondStyle,
						{ zIndex: frontSlot === index ? 1 : 0 },
					]}
				>
					<Image
						source={source ? { uri: source, headers: mediaHeaders } : undefined}
						resizeMode='cover'
						style={StyleSheet.absoluteFill}
						onLoad={() => {
							if (!source) return
							const slot = index === 0 ? 0 : 1
							loaded.current[slot] = source
							ready(slot, source)
						}}
						onError={() => {
							if (source && target.current === source) onFailure(source)
						}}
					/>
				</Animated.View>
			))}
		</>
	)
}
