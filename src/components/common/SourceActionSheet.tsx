import {
	forwardRef,
	lazy,
	Suspense,
	useEffect,
	useState,
	type ReactNode,
} from 'react'

export interface SourceActionSheetHandle {
	dismiss: () => void
}

export interface SourceActionSheetProps {
	visible: boolean
	dimOpacity?: number
	onDismiss: () => void
	onPresentError?: () => void
	children: (onAction: (action: () => void) => void) => ReactNode
}

const Body = lazy(() => import('./SourceActionSheetBody'))

/** 首次打开才加载原生模块；之后保留容器，动作只由 onDidDismiss 执行。 */
export const SourceActionSheet = forwardRef<
	SourceActionSheetHandle,
	SourceActionSheetProps
>(function SourceActionSheet(props, controllerRef) {
	const [mounted, setMounted] = useState(props.visible)
	useEffect(() => {
		if (props.visible) setMounted(true)
	}, [props.visible])

	if (!mounted) return null

	return (
		<Suspense fallback={null}>
			<Body
				{...props}
				controllerRef={controllerRef}
			/>
		</Suspense>
	)
})
