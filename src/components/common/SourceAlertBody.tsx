import { useEffect, useRef } from 'react'
import { Dialog, Text } from 'react-native-paper'

import type { SourceAlertProps } from './SourceAlert'
import Button from './SourceButton'
import { SourceModalOverlay } from './SourceModalOverlay'

export default function SourceAlertBody({
	title,
	message,
	confirmText,
	onConfirm,
	onClose,
	cancelText = '取消',
	cancelable = false,
}: SourceAlertProps) {
	const pending = useRef<(() => void) | null>(null)
	useEffect(
		() => () => {
			const action = pending.current
			pending.current = null

			if (action) setImmediate(action)
		},
		[],
	)

	return (
		<SourceModalOverlay onDismiss={cancelable ? onClose : undefined}>
			<Dialog.Title testID='alert-title'>{title}</Dialog.Title>
			<Dialog.Content>
				{/* 原版接受 ReactNode，并只为文本添加 Paper 字体样式；这是组件显示分支。 */}
				{/* oxlint-disable-next-line anti-slop/no-runtime-typeof */}
				{typeof message === 'string' || typeof message === 'number' ? (
					<Text variant='bodyMedium'>{message}</Text>
				) : (
					message
				)}
			</Dialog.Content>
			<Dialog.Actions>
				<Button
					testID='alert-cancel'
					onPress={onClose}
				>
					{cancelText}
				</Button>
				<Button
					testID='alert-confirm'
					onPress={() => {
						pending.current = onConfirm
						onClose()
					}}
				>
					{confirmText}
				</Button>
			</Dialog.Actions>
		</SourceModalOverlay>
	)
}
