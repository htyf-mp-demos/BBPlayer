import MaskedView from '@react-native-masked-view/masked-view'
import { useState, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { squircleRectPath } from '../../features/player/utils/squirclePath'

/** 以现有 SVG/MaskedView 绘制原版 Squircle，不新增原生视图。 */
export function SquircleSurface({
	children,
	style,
	radius,
	smoothing = 0.6,
}: {
	children: ReactNode
	style?: StyleProp<ViewStyle>
	radius: number
	smoothing?: number
}) {
	const [size, setSize] = useState({ width: 0, height: 0 })

	return (
		<MaskedView
			style={style}
			onLayout={({ nativeEvent: { layout } }) =>
				setSize((previous) =>
					previous.width === layout.width && previous.height === layout.height
						? previous
						: { width: layout.width, height: layout.height },
				)
			}
			maskElement={
				<Svg
					width={size.width}
					height={size.height}
				>
					<Path
						d={squircleRectPath(size.width, size.height, radius, smoothing)}
						fill='white'
					/>
				</Svg>
			}
		>
			<View
				collapsable={false}
				style={{ flexShrink: 1 }}
			>
				{children}
			</View>
		</MaskedView>
	)
}
