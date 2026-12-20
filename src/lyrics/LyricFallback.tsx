import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { ActivityIndicator, Text } from 'react-native-paper'

import { LyricMask } from './LyricMask'

/** 原版 PlayerLyrics：请求加载/错误早返回，原始歌词和数据内提示沿用歌词遮罩。 */
export function LyricFallback({
	loading,
	requestError,
	message,
	lrc = '',
	translation,
	bottomFadeHeight = 60,
}: {
	loading: boolean
	requestError?: string
	message?: string
	lrc?: string
	translation?: string
	bottomFadeHeight?: number
}) {
	const window = useWindowDimensions()

	if (loading)
		return (
			<View style={styles.loading}>
				<ActivityIndicator size='large' />
			</View>
		)

	if (requestError) return <ErrorMessage message={requestError} />

	return (
		<LyricMask bottomFadeHeight={bottomFadeHeight}>
			{message ? (
				<ErrorMessage message={message} />
			) : (
				<ScrollView
					contentContainerStyle={{
						justifyContent: 'center',
						alignItems: 'center',
						paddingTop: window.height * 0.05,
						paddingBottom: window.height * 0.5,
					}}
				>
					<Text
						variant='bodyMedium'
						style={styles.text}
					>
						原始歌词：{lrc}
						{translation ? `\n\n翻译歌词：${translation}` : ''}
					</Text>
				</ScrollView>
			)}
		</LyricMask>
	)
}

function ErrorMessage({ message }: { message: string }) {
	return (
		<ScrollView
			style={styles.error}
			contentContainerStyle={styles.errorContent}
		>
			<Text
				variant='bodyMedium'
				style={styles.text}
			>
				{message}
			</Text>
		</ScrollView>
	)
}

const styles = StyleSheet.create({
	loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
	error: { flex: 1, marginHorizontal: 30 },
	errorContent: {
		justifyContent: 'center',
		alignItems: 'center',
		marginTop: 40,
	},
	text: { textAlign: 'center' },
})
