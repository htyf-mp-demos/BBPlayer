import { useFocusEffect, usePreventRemove } from '@react-navigation/native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BackHandler, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Icon, Text, useTheme } from 'react-native-paper'
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import Button from '../../components/common/SourceButton'

const ICON_SIZE = 72

function WelcomeSlide() {
	const { colors } = useTheme()

	return (
		<View style={slideStyles.content}>
			<Animated.Image
				source={require('../../../../../../github/BBPlayer/apps/mobile/assets/images/icon.png')}
				style={slideStyles.logo}
				resizeMode='contain'
			/>
			<Text
				variant='displaySmall'
				style={[slideStyles.title, { color: colors.onSurface }]}
			>
				欢迎使用
			</Text>
			<Text
				variant='headlineLarge'
				style={[slideStyles.brand, { color: colors.primary }]}
			>
				BBPlayer
			</Text>
			<Text
				variant='bodyLarge'
				style={[slideStyles.desc, { color: colors.onSurfaceVariant }]}
			>
				你的 BiliBili 音乐伴侣{'\n'}开源 · 简洁 · 纯粹
			</Text>
		</View>
	)
}

function DisclaimerSlide() {
	const { colors } = useTheme()

	return (
		<View style={slideStyles.content}>
			<Icon
				source='shield-alert'
				size={ICON_SIZE}
				color={colors.error}
			/>
			<Text
				variant='displaySmall'
				style={[slideStyles.title, { color: colors.onSurface }]}
			>
				安全提示
			</Text>
			<Text
				variant='bodyLarge'
				style={[slideStyles.desc, { color: colors.onSurfaceVariant }]}
			>
				虽然开发者尽力负责任地调用 BiliBili API，但
				<Text style={{ fontWeight: '800', color: colors.error }}>
					{' 仍不保证 '}
				</Text>
				您的账号安全无虞。{'\n\n'}
				您可能会遇到包括但不限于：账号被风控、短期封禁乃至永久封禁等风险。请权衡利弊后再选择登录。
				{'\n\n'}
				选择「游客模式」仍可使用本地播放列表、搜索、查看合集等大部分功能。
			</Text>
		</View>
	)
}

function StartSlide({
	onQRCode,
	onPhone,
	onGuest,
}: {
	onQRCode: () => void
	onPhone: () => void
	onGuest: () => void
}) {
	const { colors } = useTheme()

	return (
		<View style={slideStyles.content}>
			<Icon
				source='rocket-launch'
				size={ICON_SIZE}
				color={colors.primary}
			/>
			<Text
				variant='displaySmall'
				style={[slideStyles.title, { color: colors.onSurface }]}
			>
				准备开始
			</Text>
			<View style={slideStyles.startOptions}>
				<Button
					testID='onboarding-qrcode-login'
					mode='contained'
					onPress={onQRCode}
					icon='qrcode-scan'
					style={slideStyles.startButton}
					contentStyle={slideStyles.startButtonContent}
				>
					扫码登录
				</Button>
				<Button
					testID='onboarding-phone-login'
					mode='outlined'
					onPress={onPhone}
					icon='cellphone'
					style={slideStyles.startButton}
					contentStyle={slideStyles.startButtonContent}
				>
					手机号登录
				</Button>
				<Button
					mode='outlined'
					testID='onboarding-guest'
					onPress={onGuest}
					style={slideStyles.guestButton}
					contentStyle={slideStyles.startButtonContent}
				>
					游客模式
				</Button>
			</View>
		</View>
	)
}

export type OnboardingDestination = 'guest' | 'qr' | 'phone'

/** 保留原版三页引导，使用目标导航与独立 MMKV 的完成回调。 */
export default function OnboardingFlow({ onFinish }: { onFinish: (target: OnboardingDestination) => void }) {
	const [step, setStep] = useState(0)
	const window = useWindowDimensions()
	const [measuredWidth, setMeasuredWidth] = useState(0)
	const width = measuredWidth || window.width
	const insets = useSafeAreaInsets()
	const { colors } = useTheme()
	const translateX = useSharedValue(0)
	const [destination, setDestination] = useState<OnboardingDestination | null>(null)
	const dispatched = useRef(false)
	const stepRef = useRef(step)
	useEffect(() => { stepRef.current = step }, [step])

	// 宿主窗口或旋转改变可用宽度时保持当前页，不能让上一视口的偏移露出相邻页。
	useEffect(() => { translateX.value = -stepRef.current * width }, [width, translateX])

	const goToStep = useCallback(
		(index: number) => {
			translateX.set(withTiming(-index * width, { duration: 300 }))
			setStep(index)
		},
		[translateX, width],
	)

	const goNext = useCallback(() => {
		if (step < 2) goToStep(step + 1)
	}, [step, goToStep])

	usePreventRemove(destination === null, () => {
		if (step > 0) goToStep(step - 1)
	})
	useFocusEffect(useCallback(() => {
		if (destination !== null) return

		const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
			if (step > 0) goToStep(step - 1)

			return true
		})

		return () => subscription.remove()
	}, [destination, step, goToStep]))

	// 等待本次提交解除 usePreventRemove 后再跳转，避免完成操作被自己的返回拦截挡住。
	useEffect(() => {
		if (destination === null || dispatched.current) return
		dispatched.current = true
		onFinish(destination)
	}, [destination, onFinish])

	const complete = useCallback(() => setDestination('guest'), [])
	const handleQRCode = useCallback(() => setDestination('qr'), [])
	const handlePhone = useCallback(() => setDestination('phone'), [])

	const animatedRowStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.value }],
	}))

	return (
		<View style={[styles.root, { backgroundColor: colors.background }]} onLayout={event => setMeasuredWidth(event.nativeEvent.layout.width)}>


			<View style={styles.slideContainer}>
				<Animated.View
					style={[styles.row, { width: width * 3 }, animatedRowStyle]}
				>
					<View style={{ width }} accessibilityElementsHidden={step !== 0} importantForAccessibility={step === 0 ? 'auto' : 'no-hide-descendants'} pointerEvents={step === 0 ? 'auto' : 'none'}><ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}><WelcomeSlide /></ScrollView></View>
					<View style={{ width }} accessibilityElementsHidden={step !== 1} importantForAccessibility={step === 1 ? 'auto' : 'no-hide-descendants'} pointerEvents={step === 1 ? 'auto' : 'none'}><ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}><DisclaimerSlide /></ScrollView></View>
					<View style={{ width }} accessibilityElementsHidden={step !== 2} importantForAccessibility={step === 2 ? 'auto' : 'no-hide-descendants'} pointerEvents={step === 2 ? 'auto' : 'none'}><ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
						<StartSlide
							onQRCode={handleQRCode}
							onPhone={handlePhone}
							onGuest={complete}
						/></ScrollView>
					</View>
				</Animated.View>
			</View>

			<View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
				<View style={styles.dots}>
					{[0, 1, 2].map((i) => (
						<View
							key={i}
							style={[
								styles.dot,
								{
									backgroundColor:
										i === step ? colors.primary : colors.surfaceVariant,
								},
								i === step && styles.dotActive,
							]}
						/>
					))}
				</View>

				{step < 2 && (
					<Button
						mode='contained'
						testID={`onboarding-next-${step}`}
						onPress={goNext}
						style={styles.actionButton}
						contentStyle={styles.actionButtonContent}
					>
						继续
					</Button>
				)}
			</View>
			{step > 0 && (
				<View style={[styles.backButton, { top: insets.top + 8 }]} pointerEvents='box-none'><Button
					onPress={() => goToStep(step - 1)}
					icon='chevron-left'
						testID='onboarding-back'
					accessibilityLabel='返回上一步'
					accessibilityRole='button'
					hitSlop={3}
				>
					{' '}
				</Button></View>
			)}
		</View>
	)
}

const styles = StyleSheet.create({
	root: {
		flex: 1,
	},
	backButton: {
		position: 'absolute',
		left: 8,
		zIndex: 1,
	},
	slideContainer: {
		flex: 1,
		overflow: 'hidden',
	},
	row: {
		flex: 1,
		flexDirection: 'row',
	},
	bottom: {
		paddingHorizontal: 24,
		alignItems: 'center',
		gap: 24,
	},
	dots: {
		flexDirection: 'row',
		gap: 8,
	},
	dot: {
		width: 8,
		height: 8,
		borderRadius: 4,
	},
	dotActive: {
		width: 24,
	},
	actionButton: {
		width: '100%',
		borderRadius: 28,
	},
	actionButtonContent: {
		paddingVertical: 6,
	},
})

const slideStyles = StyleSheet.create({
	content: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 32,
	},
	logo: {
		width: 120,
		height: 120,
		borderRadius: 24,
		marginBottom: 32,
	},
	icon: {
		marginBottom: 24,
	},
	title: {
		marginBottom: 8,
		fontWeight: '700',
	},
	brand: {
		marginBottom: 16,
		fontWeight: '800',
	},
	desc: {
		textAlign: 'center',
		lineHeight: 24,
	},
	startOptions: {
		marginTop: 32,
		width: '100%',
		gap: 12,
	},
	startButton: {
		width: '100%',
		borderRadius: 16,
	},
	startButtonContent: {
		paddingVertical: 6,
	},
	guestButton: {
		alignSelf: 'center',
		marginTop: 8,
	},
})
