import { useEffect, useState } from 'react'
import { Keyboard, StyleSheet, View } from 'react-native'
import { Dialog, Snackbar, Text, TextInput } from 'react-native-paper'

import Button from '../../../../components/common/SourceButton'
import { SourceModalOverlay } from '../../../../components/common/SourceModalOverlay'
import { formatDurationToHHMMSS } from '../../utils/sliderGeometry'

import type { SleepTimerDialogProps } from './PlayerDialogs'

const PRESET_DURATIONS = [15, 30, 45, 60] // in minutes

const SleepTimerModal = ({
	endAt: sleepTimerEndAt,
	onSet,
	onCancel,
	onClose,
	onMessage,
}: SleepTimerDialogProps) => {
	const [now, setNow] = useState(Date.now)
	const [customInputVisible, setCustomInputVisible] = useState(false)
	const [customMinutes, setCustomMinutes] = useState('')
	const [error, setError] = useState('')

	const remainingTime = sleepTimerEndAt
		? Math.max(0, Math.round((sleepTimerEndAt - now) / 1000))
		: null

	useEffect(() => {
		if (!sleepTimerEndAt) return
		const interval = setInterval(() => setNow(Date.now()), 1000)

		return () => clearInterval(interval)
	}, [sleepTimerEndAt])
	useEffect(() => () => Keyboard.dismiss(), [])

	const handleSetTimer = async (minutes: number) => {
		try {
			await onSet(minutes)
			onMessage('设置定时器成功')
			onClose()
		} catch (e) {
			setError(`设置定时器失败：${e instanceof Error ? e.message : '未知错误'}`)
		}
	}

	const handleCancelTimer = async () => {
		try {
			await onCancel()
			onMessage('取消定时器成功')
			onClose()
		} catch (e) {
			setError(`取消定时器失败：${e instanceof Error ? e.message : '未知错误'}`)
		}
	}

	return (
		<View
			style={StyleSheet.absoluteFill}
			pointerEvents='box-none'
		>
			<SourceModalOverlay onDismiss={onClose}>
				<Dialog.Title>定时关闭</Dialog.Title>
				<Dialog.Content>
					{remainingTime ? (
						<View style={styles.remainingTimeContainer}>
							<Text variant='headlineMedium'>
								剩余 {formatDurationToHHMMSS(remainingTime)}
							</Text>
						</View>
					) : (
						<Text style={styles.promptText}>选择一个预设时间或自定义</Text>
					)}
					<View style={styles.presetContainer}>
						{PRESET_DURATIONS.map((minutes) => (
							// On iOS, Paper's Surface moves flexBasis to its inner column,
							// where the percentage would set the button's height instead.
							<View
								key={minutes}
								style={styles.presetButton}
							>
								<Button
									testID='sleep-timer-preset'
									mode='contained-tonal'
									onPress={() => handleSetTimer(minutes)}
								>
									{minutes}
									{'\u2009'}分钟
								</Button>
							</View>
						))}
					</View>
					{customInputVisible ? (
						<View style={styles.customInputContainer}>
							<TextInput
								label='分钟'
								value={customMinutes}
								onChangeText={setCustomMinutes}
								keyboardType='numeric'
								autoFocus
								mode='outlined'
								style={styles.customInput}
							/>
							<Button
								testID='sleep-timer-custom-confirm'
								mode='contained'
								onPress={async () => {
									const minutes = parseInt(customMinutes, 10)

									if (!isNaN(minutes) && minutes > 0) {
										await handleSetTimer(minutes)
									}
								}}
							>
								设置
							</Button>
						</View>
					) : (
						<Button
							mode='text'
							onPress={() => setCustomInputVisible(true)}
						>
							自定义
						</Button>
					)}
				</Dialog.Content>
				<Dialog.Actions>
					{sleepTimerEndAt && (
						<Button
							testID='sleep-timer-cancel'
							onPress={handleCancelTimer}
							textColor='red'
						>
							取消定时器
						</Button>
					)}
					<Button onPress={() => onClose()}>关闭</Button>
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
	remainingTimeContainer: {
		alignItems: 'center',
		marginBottom: 16,
	},
	promptText: {
		textAlign: 'center',
		marginBottom: 16,
	},
	presetContainer: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: 8,
		marginBottom: 8,
	},
	presetButton: {
		flexBasis: '45%',
		flexGrow: 1,
	},
	customInputContainer: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	customInput: {
		flex: 1,
		marginRight: 8,
	},
})

export default SleepTimerModal
