import type { ReactNode } from 'react'

import { SourceActionSheet } from '../../../../components/common/SourceActionSheet'

export interface PlayerFunctionalSheetProps {
	visible: boolean
	pureWhite: boolean
	onDismiss: () => void
	children: (onAction: (action: () => void) => void) => ReactNode
}

/** 首次打开后保留原生 Sheet，让关闭完成事件负责执行后续操作。 */
export function PlayerFunctionalSheet(props: PlayerFunctionalSheetProps) {
	return (
		<SourceActionSheet
			visible={props.visible}
			dimOpacity={props.pureWhite ? 0 : undefined}
			onDismiss={props.onDismiss}
		>
			{props.children}
		</SourceActionSheet>
	)
}
