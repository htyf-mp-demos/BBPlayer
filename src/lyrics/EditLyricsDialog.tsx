import { lazy, memo, Suspense } from 'react'

export interface LyricsDraft {
	lrc: string
	tlyric: string
	romalrc: string
}

export interface EditLyricsDialogProps {
	initialValue: LyricsDraft
	onSave: (value: LyricsDraft) => void
	onClear: () => void
	onClose: () => void
}

const Body = lazy(() => import('./EditLyricsDialogBody'))

/** 等宿主共享模块就绪后再加载原版 TabView；关闭时卸载以丢弃未保存草稿。 */
export const EditLyricsDialog = memo(function EditLyricsDialog(
	props: EditLyricsDialogProps,
) {
	return (
		<Suspense fallback={null}>
			<Body {...props} />
		</Suspense>
	)
})
