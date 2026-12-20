import { verify } from '@bbplayer/splash'
import { useEffect, useState } from 'react'
import { Keyboard, Linking, StyleSheet, Text, View } from 'react-native'
import {
	Dialog,
	Snackbar,
	Text as PaperText,
	TextInput,
	useTheme,
} from 'react-native-paper'
import { TabBar, TabView } from 'react-native-tab-view'

import Button from '../components/common/SourceButton'
import { SourceModalOverlay } from '../components/common/SourceModalOverlay'

import type { EditLyricsDialogProps, LyricsDraft } from './EditLyricsDialog'

const routes: { key: keyof LyricsDraft; title: string; placeholder: string }[] =
	[
		{ key: 'lrc', title: '主歌词', placeholder: '在此输入 LRC 格式歌词' },
		{ key: 'tlyric', title: '翻译', placeholder: '在此输入翻译歌词' },
		{ key: 'romalrc', title: '罗马音', placeholder: '在此输入罗马音歌词' },
	]

/** UI 来自原版 EditLyrics，保存与清除回调由小程序 MMKV 边界提供。 */
export default function EditLyricsDialogBody({
	initialValue,
	onSave,
	onClear,
	onClose,
}: EditLyricsDialogProps) {
	const theme = useTheme()
	const [draft, setDraft] = useState(initialValue)
	const [index, setIndex] = useState(0)

	const [confirmation, setConfirmation] = useState<string | null>(null)

	const [error, setError] = useState('')
	useEffect(() => () => Keyboard.dismiss(), [])

	const save = () => {
		try {
			onSave(draft)
		} catch (cause) {
			setError(
				`保存歌词失败：${cause instanceof Error ? cause.message : '未知错误'}`,
			)
		}
	}

	const confirm = () => {
		const result = verify(draft.lrc)

		if (result.isValid) save()
		else
			setConfirmation(
				`第 ${result.error.line} 行存在错误: ${result.error.message}`,
			)
	}

	const clear = () => {
		setConfirmation(null)

		try {
			onClear()
		} catch (cause) {
			setError(
				`清除歌词失败：${cause instanceof Error ? cause.message : '未知错误'}`,
			)
		}
	}

	const renderScene = ({ route }: { route: { key: string } }) => {
		const tab = routes.find((item) => item.key === route.key)

		if (!tab) return null

		return (
			<View style={styles.inputContainer}>
				<TextInput
					accessibilityLabel={tab.title}
					label={tab.title}
					value={draft[tab.key]}
					onChangeText={(value) =>
						setDraft((previous) => ({ ...previous, [tab.key]: value }))
					}
					mode='outlined'
					multiline
					style={styles.input}
					textAlignVertical='top'
					placeholder={tab.placeholder}
				/>
			</View>
		)
	}

	return (
		<View
			style={StyleSheet.absoluteFill}
			pointerEvents='box-none'
		>
			<SourceModalOverlay onDismiss={onClose}>
				<Dialog.Title>编辑歌词</Dialog.Title>
				<Dialog.Content style={styles.content}>
					<View style={styles.header}>
						<Text style={{ color: theme.colors.onSurfaceVariant }}>
							我们的歌词遵循 SPL(LRC) 规范，
						</Text>
						<Text
							style={{
								color: theme.colors.primary,
								textDecorationLine: 'underline',
							}}
							onPress={() =>
								void Linking.openURL('https://moriafly.com/standards/spl.html')
							}
						>
							点击查看规范详情
						</Text>
					</View>
					<TabView
						navigationState={{ index, routes }}
						renderTabBar={(props) => (
							<TabBar
								style={{ backgroundColor: theme.colors.background }}
								indicatorStyle={{
									backgroundColor: theme.colors.onSecondaryContainer,
								}}
								activeColor={theme.colors.onSecondaryContainer}
								inactiveColor={theme.colors.onSurface}
								{...props}
							/>
						)}
						renderScene={renderScene}
						onIndexChange={setIndex}
						style={styles.tabView}
					/>
				</Dialog.Content>
				<Dialog.Actions>
					<Button
						testID='edit-lyrics-clear'
						onPress={() => setConfirmation('clear')}
					>
						清除歌词
					</Button>
					<Button onPress={onClose}>取消</Button>
					<Button
						testID='edit-lyrics-confirm'
						onPress={confirm}
					>
						确定
					</Button>
				</Dialog.Actions>
			</SourceModalOverlay>
			{confirmation !== null ? (
				<SourceModalOverlay contentStyle={{ zIndex: 1100 }}>
					<Dialog.Title testID='alert-title'>
						{confirmation === 'clear' ? '清除歌词？' : '歌词格式错误'}
					</Dialog.Title>
					<Dialog.Content>
						<PaperText variant='bodyMedium'>
							{confirmation === 'clear'
								? '清除后会标记该歌曲跳过自动歌词获取，并立即隐藏歌词显示。'
								: confirmation}
						</PaperText>
					</Dialog.Content>
					<Dialog.Actions>
						<Button
							testID='alert-cancel'
							onPress={() => setConfirmation(null)}
						>
							取消
						</Button>
						<Button
							testID='alert-confirm'
							onPress={
								confirmation === 'clear'
									? clear
									: () => {
											setConfirmation(null)
											save()
										}
							}
						>
							{confirmation === 'clear' ? '清除' : '仍要保存'}
						</Button>
					</Dialog.Actions>
				</SourceModalOverlay>
			) : null}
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
	content: {
		paddingHorizontal: 0,
		paddingBottom: 0,
		marginBottom: 8,
		height: 350,
	},
	header: {
		paddingHorizontal: 24,
		paddingBottom: 12,
		flexDirection: 'row',
		flexWrap: 'wrap',
	},
	tabView: { flex: 1 },
	inputContainer: { flex: 1, paddingHorizontal: 16, paddingTop: 10 },
	input: { flex: 1, fontSize: 14 },
})
