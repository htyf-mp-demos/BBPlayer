import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, type ViewStyle } from 'react-native'
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import { useTheme } from 'react-native-paper'
import Animated, {
	createAnimatedComponent,
	useAnimatedStyle,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useDialogHorizontalMargin } from '../../hooks/ui/useResponsiveLayout'

import { SquircleSurface } from './SquircleSurface'

const AnimatedPressable = createAnimatedComponent(Pressable)

/** 原版 AnimatedModalOverlay；以普通 View 代替 TV 焦点范围，曲线使用同一几何。 */
export function SourceModalOverlay({
	children,
	onDismiss,
	contentStyle,
}: {
	children: ReactNode
	onDismiss?: () => void
	contentStyle?: ViewStyle
}) {
	const insets = useSafeAreaInsets()
	const { height } = useReanimatedKeyboardAnimation()
	const theme = useTheme()

	const marginHorizontal = useDialogHorizontalMargin(
		Math.max(insets.left, insets.right, 26),
	)

	const [shown, setShown] = useState(false)

	const avoiding = useAnimatedStyle(() => ({
		paddingBottom: Math.max(0, Math.abs(height.value) - insets.bottom),
	}))

	return (
		<Animated.View style={styles.scope}>
			<AnimatedPressable
				style={[styles.wrapper, avoiding]}
				onPress={onDismiss}
				accessible={false}
			>
				<Pressable
					style={[styles.content, { marginHorizontal, opacity: shown ? 1 : 0 }]}
					onLayout={(e) =>
						setShown(
							e.nativeEvent.layout.height > 0 && e.nativeEvent.layout.width > 0,
						)
					}
					onPress={(e) => e.stopPropagation()}
					accessible={false}
				>
					<SquircleSurface
						radius={32}
						style={[
							styles.inner,
							{ backgroundColor: theme.colors.surface },
							contentStyle,
						]}
					>
						{children}
					</SquircleSurface>
				</Pressable>
			</AnimatedPressable>
		</Animated.View>
	)
}

const styles = StyleSheet.create({
	scope: { ...StyleSheet.absoluteFill, zIndex: 1000 },
	wrapper: {
		...StyleSheet.absoluteFill,
		justifyContent: 'center',
		backgroundColor: 'rgba(0,0,0,0.5)',
		zIndex: 1000,
	},
	content: { maxHeight: '85%' },
	inner: {
		flexShrink: 1,
		paddingTop: 10,
		elevation: 24,
		borderRadius: 32,
		overflow: 'hidden',
	},
})
