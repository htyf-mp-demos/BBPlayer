import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Dialog, Snackbar, Text } from 'react-native-paper'

import Button from '../../../../components/common/SourceButton'
import { SourceModalOverlay } from '../../../../components/common/SourceModalOverlay'

import PlaybackSpeedSlider from './PlaybackSpeedSlider'
import type { PlaybackSpeedDialogProps } from './PlayerDialogs'

const MIN_SPEED = 0.1
const MAX_SPEED = 3.0
const SPEED_STEP = 0.1
const SPEED_STEPS = Math.round((MAX_SPEED - MIN_SPEED) / SPEED_STEP) - 1

const roundSpeed = (value: number) => Math.round(value * 100) / 100

const PlaybackSpeedModal = ({
	value,
	onChange,
	onClose,
}: PlaybackSpeedDialogProps) => {
	const [speed, setSpeed] = useState(value)
	const [error, setError] = useState('')
	const committedSpeedRef = useRef(value)
	const pendingSpeedRef = useRef(value)
	useEffect(() => {
		committedSpeedRef.current = value
		pendingSpeedRef.current = value
		setSpeed(value)
	}, [value])

	const commitSpeed = async (newSpeed: number) => {
		try {
			const clampedSpeed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, newSpeed))
			await onChange(clampedSpeed)
		} catch (e) {
			setSpeed(committedSpeedRef.current)
			setError(
				`设置播放速度失败：${e instanceof Error ? e.message : '未知错误'}`,
			)
		}
	}

	const handleValueChange = (next: number) => {
		const roundedSpeed = roundSpeed(next)
		pendingSpeedRef.current = roundedSpeed
		setSpeed(roundedSpeed)
	}

	const handleValueChangeFinished = () => {
		void commitSpeed(pendingSpeedRef.current)
	}

	const handleReset = () => {
		pendingSpeedRef.current = 1.0
		setSpeed(1.0)
		void commitSpeed(1.0)
	}

	return (
		<View
			style={StyleSheet.absoluteFill}
			pointerEvents='box-none'
		>
			<SourceModalOverlay onDismiss={onClose}>
				<Dialog.Title>播放速度</Dialog.Title>
				<Dialog.Content>
					<View style={styles.headerContainer}>
						<Text
							variant='headlineMedium'
							style={styles.speedDisplay}
						>
							当前: {speed.toFixed(2)}x
						</Text>
					</View>

					<View style={styles.sliderContainer}>
						<PlaybackSpeedSlider
							value={speed}
							min={MIN_SPEED}
							max={MAX_SPEED}
							steps={SPEED_STEPS}
							onValueChange={handleValueChange}
							onValueChangeFinished={handleValueChangeFinished}
						/>
					</View>
				</Dialog.Content>
				<Dialog.Actions>
					<Button
						testID='playback-speed-reset'
						onPress={handleReset}
					>
						重置
					</Button>
					<Button onPress={onClose}>关闭</Button>
				</Dialog.Actions>
			</SourceModalOverlay>
			<Snackbar
				visible={!!error}
				onDismiss={() => setError('')}
				wrapperStyle={{ zIndex: 2000 }}
			>
				{error}
			</Snackbar>
		</View>
	)
}

const styles = StyleSheet.create({
	headerContainer: {
		alignItems: 'center',
		marginBottom: 16,
	},
	speedDisplay: {
		fontWeight: 'bold',
	},
	sliderContainer: {
		marginTop: 8,
	},
})

export default PlaybackSpeedModal
