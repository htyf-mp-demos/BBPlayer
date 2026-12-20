import { View } from 'react-native'
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper'

import { SquircleSurface } from '../../../../components/common/SquircleSurface'

/** 原版 PlayerMenuContent.HighFreqButton，仅将 Squircle 原生视图换为同曲线遮罩。 */
export function HighFreqButton({
	icon,
	label,
	onPress,
	testID,
}: {
	icon: string
	label: string
	onPress: () => void
	testID?: string
}) {
	const { colors } = useTheme()

	return (
		<SquircleSurface
			radius={20}
			style={{
				borderRadius: 20,
				overflow: 'hidden',
				backgroundColor: colors.elevation.level2,
				flex: 1,
				marginHorizontal: 4,
			}}
		>
			<TouchableRipple
				onPress={onPress}
				style={{ flex: 1 }}
				testID={testID}
				accessibilityRole='button'
				accessibilityLabel={label}
			>
				<View
					style={{
						alignItems: 'center',
						justifyContent: 'center',
						paddingVertical: 16,
						height: 80,
					}}
				>
					<Icon
						source={icon}
						size={28}
					/>
					<Text
						variant='labelMedium'
						style={{ marginTop: 8 }}
					>
						{label}
					</Text>
				</View>
			</TouchableRipple>
		</SquircleSurface>
	)
}
