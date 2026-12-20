import { lazy, Suspense, type ReactNode } from 'react'

export interface SourceAlertProps {
	title: string
	message?: ReactNode
	confirmText: string
	onConfirm: () => void
	onClose: () => void
	cancelText?: string
	cancelable?: boolean
}

const Body = lazy(() => import('./SourceAlertBody'))

/** 原版 Alert 的内容与通用遮罩；动作在关闭卸载后执行。 */
export function SourceAlert(props: SourceAlertProps) {
	return (
		<Suspense fallback={null}>
			<Body {...props} />
		</Suspense>
	)
}
