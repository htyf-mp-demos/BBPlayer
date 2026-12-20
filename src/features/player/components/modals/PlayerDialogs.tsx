import { lazy, Suspense } from 'react'

export interface PlaybackSpeedDialogProps {
	value: number
	onChange: (speed: number) => void | Promise<void>
	onClose: () => void
}

export interface SleepTimerDialogProps {
	endAt: number | null
	onSet: (minutes: number) => void | Promise<void>
	onCancel: () => void | Promise<void>
	onClose: () => void
	onMessage: (message: string) => void
}

const SpeedBody = lazy(() => import('./PlaybackSpeedDialogBody'))
const TimerBody = lazy(() => import('./SleepTimerDialogBody'))

/** 共享原生模块初始化后加载原版弹窗；关闭时卸载临时输入。 */
export function PlaybackSpeedDialog(props: PlaybackSpeedDialogProps) {
	return (
		<Suspense fallback={null}>
			<SpeedBody {...props} />
		</Suspense>
	)
}

export function SleepTimerDialog(props: SleepTimerDialogProps) {
	return (
		<Suspense fallback={null}>
			<TimerBody {...props} />
		</Suspense>
	)
}
