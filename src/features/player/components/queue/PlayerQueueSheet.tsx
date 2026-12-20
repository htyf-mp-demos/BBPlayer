import { lazy, memo, Suspense, useEffect, useState } from 'react'

export interface QueueSheetTrack {
	id: string
	title: string
	artist?: string | null
	queueIndex: number
}

export interface PlayerQueueSheetProps {
	visible: boolean
	pureWhite: boolean
	tracks: QueueSheetTrack[]
	currentId?: string
	shuffle: boolean
	error?: string
	onDismiss: () => void
	onPlay: (queueIndex: number) => void
	onRemove: (queueIndex: number) => void
	onMove: (from: number, to: number) => void
	onReverse: () => void
	onSave: () => void
	onClear: () => void
}

const Body = lazy(() => import('./PlayerQueueSheetBody'))

/** 原生容器首次打开才加载，之后常驻，与源码队列生命周期一致。 */
export const PlayerQueueSheet = memo(function PlayerQueueSheet(
	props: PlayerQueueSheetProps,
) {
	const [mounted, setMounted] = useState(props.visible)
	useEffect(() => {
		if (props.visible) setMounted(true)
	}, [props.visible])

	if (!mounted) return null

	return (
		<Suspense fallback={null}>
			<Body {...props} />
		</Suspense>
	)
})
