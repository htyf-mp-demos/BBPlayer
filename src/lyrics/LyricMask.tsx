import MaskedView from '@react-native-masked-view/masked-view'
import { useId, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

/** 与原版相同的固定 60 点顶部渐隐、弹性中段和底部渐隐，首帧不依赖 JS 测量。 */
export function LyricMask({
	children,
	bottomFadeHeight = 60,
	disabled = false,
}: {
	children: ReactNode
	bottomFadeHeight?: number
	disabled?: boolean
}) {
	const id = useId()

	return (
		<MaskedView
			style={styles.fill}
			maskElement={
				<View
					collapsable={false}
					style={styles.fill}
					pointerEvents='none'
				>
					<Svg
						width='100%'
						height={60}
					>
						<Defs>
							<LinearGradient
								id={`${id}-top`}
								x1='0'
								y1='0'
								x2='0'
								y2='1'
							>
								<Stop
									offset='0'
									stopColor='white'
									stopOpacity={0}
								/>
								<Stop
									offset='1'
									stopColor='white'
									stopOpacity={1}
								/>
							</LinearGradient>
						</Defs>
						<Rect
							width='100%'
							height='100%'
							fill={`url(#${id}-top)`}
						/>
					</Svg>
					<View style={styles.solid} />
					<Svg
						width='100%'
						height={bottomFadeHeight}
					>
						<Defs>
							<LinearGradient
								id={`${id}-bottom`}
								x1='0'
								y1='0'
								x2='0'
								y2='1'
							>
								<Stop
									offset='0'
									stopColor='white'
									stopOpacity={1}
								/>
								<Stop
									offset={Math.min(1, 60 / bottomFadeHeight)}
									stopColor='white'
									stopOpacity={0}
								/>
								<Stop
									offset='1'
									stopColor='white'
									stopOpacity={0}
								/>
							</LinearGradient>
						</Defs>
						<Rect
							width='100%'
							height='100%'
							fill={`url(#${id}-bottom)`}
						/>
					</Svg>
				</View>
			}
		>
			<View
				collapsable={false}
				style={styles.fill}
				pointerEvents={disabled ? 'none' : 'auto'}
			>
				{children}
			</View>
		</MaskedView>
	)
}

const styles = StyleSheet.create({
	fill: { flex: 1 },
	solid: { flex: 1, backgroundColor: 'white' },
})
