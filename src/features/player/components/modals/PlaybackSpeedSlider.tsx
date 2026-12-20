import WavySlider from 'expo-wavy-slider/src/PlainSlider'
import { StyleSheet, View } from 'react-native'
import { useTheme } from 'react-native-paper'
import { scheduleOnRN } from 'react-native-worklets'

export interface PlaybackSpeedSliderProps {
	value: number
	min: number
	max: number
	steps: number
	onValueChange: (value: number) => void
	onValueChangeFinished: () => void
}

/** 原版 iOS PlaybackSpeedSlider；直接引用工作区 Skia 实现，避开 Android 模块入口。 */
export default function PlaybackSpeedSlider({
	value,
	min,
	max,
	steps,
	onValueChange,
	onValueChangeFinished,
}: PlaybackSpeedSliderProps) {
	const { colors } = useTheme()
	const step = (max - min) / (steps + 1)

	const handleValueChange = (next: number) => {
		'worklet'
		scheduleOnRN(onValueChange, min + Math.round((next - min) / step) * step)
	}

	const handleValueChangeFinished = () => {
		'worklet'
		scheduleOnRN(onValueChangeFinished)
	}

	const adjustByStep = (direction: number) => {
		onValueChange(Math.min(Math.max(value + direction * step, min), max))
		onValueChangeFinished()
	}

	return (
		<View
			accessible
			accessibilityRole='adjustable'
			accessibilityLabel='播放速度'
			accessibilityValue={{ text: `${value.toFixed(2)}x` }}
			accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
			onAccessibilityAction={(event) =>
				adjustByStep(event.nativeEvent.actionName === 'increment' ? 1 : -1)
			}
		>
			<WavySlider
				style={styles.slider}
				value={value}
				min={min}
				max={max}
				colors={{
					activeTrackColor: colors.primary,
					inactiveTrackColor: colors.surfaceVariant,
					thumbColor: colors.primary,
				}}
				onValueChange={handleValueChange}
				onValueChangeFinished={handleValueChangeFinished}
			/>
		</View>
	)
}

const styles = StyleSheet.create({ slider: { height: 44 } })
