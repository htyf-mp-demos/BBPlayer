import jssdk from '@htyf-mp/js-sdk'
import { useNavigation, type ParamListBase } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { useCallback, useEffect, useRef, useState } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Text } from 'react-native-paper'
import Animated, {
	interpolate,
	Extrapolation,
	useAnimatedStyle,
	type SharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { titleWidth } from '../../../capsule'
import IconButton from '../../../components/common/SourceIconButton'

/** 原版标题栏；仅在本行和宿主胶囊相交时，把标题和更多按钮放在胶囊左侧。 */
export function PlayerHeader({
	title,
	status = '正在播放',
	progress,
	reader,
	onBack,
	onMore,
}: {
	title: string
	status?: string
	progress?: SharedValue<number>
	reader: boolean
	onBack: () => void
	onMore: () => void
}) {
	const bounds = useRef<Parameters<typeof titleWidth>[0] | undefined>(undefined)

	const capsule = useRef<
		ReturnType<typeof jssdk.getMenuButtonBoundingClientRect> | undefined
	>(undefined)

	const [available, setAvailable] = useState<number>()
	const { width, height } = useWindowDimensions()
	const { top, left, right } = useSafeAreaInsets()
	const navigation = useNavigation<StackNavigationProp<ParamListBase>>()

	const measure = useCallback(() => {
		if (bounds.current)
			setAvailable(titleWidth(bounds.current, capsule.current))
	}, [])

	useEffect(() => {
		let active = true

		const refresh = () => {
			capsule.current = jssdk.getMenuButtonBoundingClientRect()
			measure()
			jssdk
				.getMenuButtonBoundingClientRectAsync?.()
				.then((rect) => {
					if (!active) return
					capsule.current = rect
					measure()
				})
				.catch(() => {})
		}

		const unsubscribe = navigation.addListener('transitionEnd', refresh)
		refresh()

		return () => {
			active = false
			unsubscribe()
		}
	}, [width, height, top, left, right, navigation, measure])

	const titleStyle = useAnimatedStyle(() => ({
		opacity: progress
			? interpolate(progress.value, [0.4, 1], [0, 1], Extrapolation.CLAMP)
			: reader
				? 1
				: 0,
	}))

	const statusStyle = useAnimatedStyle(() => ({
		opacity: progress
			? interpolate(progress.value, [0, 0.4], [1, 0], Extrapolation.CLAMP)
			: reader
				? 0
				: 1,
	}))

	return (
		<View
			onLayout={({ nativeEvent: { layout } }) => {
				// 此标题栏直接放在全窗口播放器根容器内，父级原点为窗口原点；layout 已含页面安全区。
				// 避免 measureInWindow 经过宿主/导航桥时读到过渡容器的坐标，不推断胶囊或设备尺寸。
				bounds.current = {
					left: layout.x,
					top: layout.y,
					right: layout.x + layout.width,
					bottom: layout.y + layout.height,
				}
				measure()
			}}
		>
			<View
				style={[
					styles.container,
					available === undefined ? null : { width: available },
				]}
			>
				<IconButton
					testID='player-close'
					accessibilityLabel='返回'
					icon={reader ? 'chevron-left' : 'chevron-down'}
					size={24}
					onPress={onBack}
				/>
				<View
					style={styles.titleContainer}
					pointerEvents='none'
				>
					<Animated.View
						accessibilityElementsHidden={reader}
						style={[styles.headerTextContainer, statusStyle]}
					>
						<Text
							variant='titleMedium'
							numberOfLines={1}
							style={styles.text}
						>
							{status}
						</Text>
					</Animated.View>
					<Animated.View
						accessibilityElementsHidden={!reader}
						style={[styles.headerTextContainer, titleStyle]}
					>
						<Text
							variant='titleMedium'
							numberOfLines={1}
							style={styles.text}
						>
							{title}
						</Text>
					</Animated.View>
				</View>
				<IconButton
					testID='player-more'
					accessibilityLabel='更多操作'
					icon='dots-vertical'
					size={24}
					onPress={onMore}
				/>
			</View>
		</View>
	)
}

const styles = StyleSheet.create({
	container: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
		paddingVertical: 8,
	},
	titleContainer: {
		flex: 1,
		minWidth: 0,
		justifyContent: 'center',
		alignItems: 'center',
		height: 40,
	},
	headerTextContainer: {
		...StyleSheet.absoluteFill,
		justifyContent: 'center',
		alignItems: 'center',
	},
	text: { textAlign: 'center' },
})
