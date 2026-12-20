import MaskedView from '@react-native-masked-view/masked-view'
import type { ReactNode } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { useTheme } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { playerReaderLayout } from '../../../hooks/ui/useResponsiveLayout'

/** 原版歌词覆盖控件与播客底部控制区；阅读内容保持整页，不混入主页面的曲名行。 */
export function PlayerReaderLayout({
	children,
	tools,
	slider,
	controls,
	embedded,
	podcast,
	fluid,
	height,
	controlsVisible = true,
}: {
	children: ReactNode
	tools: ReactNode
	slider: ReactNode
	controls: ReactNode
	embedded: boolean
	podcast: boolean
	fluid: boolean
	height: number
	controlsVisible?: boolean
}) {
	const { colors } = useTheme()
	const insets = useSafeAreaInsets()
	const window = useWindowDimensions()

	const { showControls, overlayHeight } = playerReaderLayout(
		height,
		insets.bottom,
		window.height,
		embedded,
	)

	if (podcast)
		return (
			<View style={styles.fill}>
				<View style={styles.fill}>{children}</View>
				{showControls ? (
					<View
						style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 8 }}
					>
						{slider}
						{controls}
					</View>
				) : null}
			</View>
		)

	return (
		<View style={styles.fill}>
			{children}
			{controlsVisible && (showControls || embedded) ? (
				<MaskedView
					style={[styles.overlay, { height: embedded ? 100 : overlayHeight }]}
					maskElement={
						<Svg
							width='100%'
							height='100%'
						>
							<Defs>
								<LinearGradient
									id='player-reader-overlay-mask'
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
										offset={`${(60 / (embedded ? 100 : overlayHeight)) * 100}%`}
										stopColor='white'
										stopOpacity={1}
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
								fill='url(#player-reader-overlay-mask)'
							/>
						</Svg>
					}
				>
					<View
						collapsable={false}
						style={styles.fill}
					>
						{!fluid ? (
							<View
								style={[
									StyleSheet.absoluteFill,
									{ backgroundColor: colors.background },
								]}
							/>
						) : null}
						<View style={[styles.controls, { bottom: embedded ? 16 : 50 }]}>
							<View style={styles.tools}>{tools}</View>
							{!embedded ? (
								<>
									{slider}
									{controls}
								</>
							) : null}
						</View>
					</View>
				</MaskedView>
			) : null}
		</View>
	)
}

const styles = StyleSheet.create({
	fill: { flex: 1, minHeight: 0 },
	overlay: { position: 'absolute', left: 0, right: 0, bottom: 0 },
	controls: { position: 'absolute', left: 0, right: 0 },
	tools: {
		flexDirection: 'row',
		justifyContent: 'flex-end',
		paddingHorizontal: 16,
		marginBottom: 4,
	},
})
