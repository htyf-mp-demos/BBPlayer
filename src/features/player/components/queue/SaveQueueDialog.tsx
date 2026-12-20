import { useState } from 'react'
import { Dialog, Portal, Text, TextInput } from 'react-native-paper'

import SourceButton from '../../../../components/common/SourceButton'

/** 源 SaveQueueToPlaylistModal 的表单；持久化由目标存储提供。 */
export function SaveQueueDialog({
	onSave,
	onClose,
}: {
	onSave: (name: string) => void
	onClose: () => void
}) {
	const [name, setName] = useState('')
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')

	const save = () => {
		if (!name.trim() || loading) return
		setLoading(true)

		try {
			onSave(name)
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : '保存播放列表失败')
			setLoading(false)
		}
	}

	return (
		<Portal>
			<Dialog
				visible
				dismissable={!loading}
				onDismiss={onClose}
			>
				<Dialog.Title>保存队列到播放列表</Dialog.Title>
				<Dialog.Content>
					<TextInput
						label='播放列表名称'
						value={name}
						onChangeText={setName}
						mode='outlined'
						style={{ backgroundColor: 'transparent' }}
					/>
					{error ? <Text accessibilityRole='alert'>{error}</Text> : null}
				</Dialog.Content>
				<Dialog.Actions>
					<SourceButton
						onPress={onClose}
						disabled={loading}
					>
						取消
					</SourceButton>
					<SourceButton
						testID='save-queue-confirm'
						onPress={save}
						loading={loading}
						disabled={loading}
					>
						保存
					</SourceButton>
				</Dialog.Actions>
			</Dialog>
		</Portal>
	)
}
