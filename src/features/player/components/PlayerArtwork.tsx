import MaskedView from '@react-native-masked-view/masked-view'
import {
	forwardRef,
	useId,
	useState,
	type ComponentRef,
	type ForwardRefExoticComponent,
	type RefAttributes,
} from 'react'
import {
	Pressable,
	TouchableOpacity,
	StyleSheet,
	useColorScheme,
	View,
} from 'react-native'
import { Text, useTheme } from 'react-native-paper'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

import {
	SQUIRCLE_RADIUS_RATIO,
	SQUIRCLE_CORNER_SMOOTHING,
} from '../../../../../../../github/BBPlayer/apps/mobile/src/theme/dimensions'
import { getGradientColors } from '../../../../../../../github/BBPlayer/apps/mobile/src/utils/color'
import { squirclePath } from '../utils/squirclePath'

import { FadingCover } from './FadingCover'

interface PlayerArtworkProps {
	title: string
	cover?: string
	podcast: boolean
	pureWhite: boolean
	onPress?: () => void
}

/** 沿用原版 TrackInfo 的自身测量、音乐圆封面、播客圆角及纯白占位规则。 */
export const PlayerArtwork: ForwardRefExoticComponent<
	PlayerArtworkProps & RefAttributes<ComponentRef<typeof View>>
> = forwardRef<ComponentRef<typeof View>, PlayerArtworkProps>(
	function PlayerArtwork({ title, cover, podcast, pureWhite, onPress }, ref) {
		const { colors } = useTheme()
		const dark = useColorScheme() === 'dark'
		const gradientId = useId()
		const [area, setArea] = useState({ width: 0, height: 0 })
		const [readyCover, setReadyCover] = useState<string>()
		const [failedCover, setFailedCover] = useState<string>()
		const uri = cover?.startsWith('//') ? `https:${cover}` : cover

		const size = Math.max(
			0,
			Math.min(area.width - (podcast ? 80 : 120), area.height - 24, 480),
		)

		const radius = size * (podcast ? SQUIRCLE_RADIUS_RATIO : 0.5)
		const label = onPress ? (podcast ? '查看字幕' : '查看歌词') : '歌曲封面'
		const gradient = getGradientColors(title, dark)

		return (
			<Pressable
				ref={ref}
				collapsable={false}
				style={[
					styles.area,
					area.width > 0 && { maxHeight: Math.max(0, area.width - 32) },
				]}
				onLayout={({ nativeEvent }) => setArea(nativeEvent.layout)}
				onPress={onPress}
				accessible={false}
			>
				<TouchableOpacity
					activeOpacity={0.8}
					testID='player-cover'
					accessibilityRole={onPress ? 'button' : 'image'}
					accessibilityLabel={label}
					accessibilityElementsHidden={podcast && size < 96}
					onPress={onPress}
					disabled={!onPress || (podcast && size < 96)}
					style={{
						width: size,
						height: size,
						opacity: podcast && size < 96 ? 0 : 1,
					}}
				>
					<MaskedView
						style={{ width: size, height: size }}
						maskElement={
							<Svg
								width={size}
								height={size}
								viewBox={`0 0 ${size} ${size}`}
							>
								<Path
									d={squirclePath(size, radius, SQUIRCLE_CORNER_SMOOTHING)}
									fill='white'
								/>
							</Svg>
						}
					>
						{/* 宿主 Fabric 要求遮罩内容具有稳定、不可折叠的根视图。 */}
						<View
							collapsable={false}
							style={{ flex: 1 }}
						>
							<View
								testID='player-cover-placeholder'
								style={[
									StyleSheet.absoluteFill,
									styles.placeholder,
									{
										opacity: pureWhite ? 1 : 0,
										backgroundColor: colors.background,
									},
								]}
							>
								<Text>{label}</Text>
							</View>
							<View
								style={[
									StyleSheet.absoluteFill,
									styles.placeholder,
									{
										opacity:
											!pureWhite &&
											(readyCover !== uri || !uri || failedCover === uri)
												? 1
												: 0,
									},
								]}
							>
								<Svg
									width='100%'
									height='100%'
									style={StyleSheet.absoluteFill}
								>
									<Defs>
										<LinearGradient
											id={gradientId}
											x1='0'
											y1='0'
											x2='1'
											y2='1'
										>
											<Stop
												offset='0'
												stopColor={gradient.color1}
											/>
											<Stop
												offset='1'
												stopColor={gradient.color2}
											/>
										</LinearGradient>
									</Defs>
									<Rect
										width='100%'
										height='100%'
										fill={`url(#${gradientId})`}
									/>
								</Svg>
								<Text
									style={{
										fontSize: Math.max(1, size * 0.45),
										fontWeight: 'bold',
										color: 'rgba(255, 255, 255, 0.7)',
									}}
								>
									{title.charAt(0).toUpperCase()}
								</Text>
							</View>
							<FadingCover
								uri={pureWhite || failedCover === uri ? undefined : uri}
								onReady={setReadyCover}
								onFailure={setFailedCover}
							/>
						</View>
					</MaskedView>
				</TouchableOpacity>
			</Pressable>
		)
	},
)

const styles = StyleSheet.create({
	area: {
		flex: 1,
		minHeight: 0,
		alignItems: 'center',
		justifyContent: 'center',
	},
	placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
