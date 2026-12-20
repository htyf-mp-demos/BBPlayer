import { TrueSheet } from '@lodev09/react-native-true-sheet'
import {
	useCallback,
	useEffect,
	useImperativeHandle,
	useRef,
	type Ref,
} from 'react'
import { ScrollView, View, type ScrollViewInstance } from 'react-native'
import { useTheme } from 'react-native-paper'

import { useDeferredSheetAction } from '../../../../../../github/BBPlayer/apps/mobile/src/hooks/ui/useDeferredSheetAction'

import type {
	SourceActionSheetHandle,
	SourceActionSheetProps,
} from './SourceActionSheet'

/** 原版 LocalTrackList／PlayerFunctionalMenu 的共同原生容器。TV 包装适配为普通 View。 */
export default function SourceActionSheetBody({
	visible,
	dimOpacity,
	onDismiss,
	onPresentError,
	children,
	controllerRef,
}: SourceActionSheetProps & { controllerRef?: Ref<SourceActionSheetHandle> }) {
	const { colors } = useTheme()
	const ref = useRef<TrueSheet>(null)
	const scroll = useRef<ScrollViewInstance>(null)
	const presented = useRef(false)
	const { deferAction, runPendingAction } = useDeferredSheetAction()

	const dismiss = useCallback(() => {
		void ref.current?.dismiss().catch(() => {})
	}, [])

	useImperativeHandle(controllerRef, () => ({ dismiss }), [dismiss])
	useEffect(() => {
		if (visible)
			void ref.current?.present().catch(() => {
				onPresentError?.()
			})
		else if (presented.current) dismiss()
	}, [visible, dismiss, onPresentError])

	const dismissed = useCallback(() => {
		presented.current = false
		onDismiss()
		runPendingAction()
	}, [onDismiss, runPendingAction])

	const shown = useCallback(() => {
		presented.current = true

		if (!visible) dismiss()
	}, [visible, dismiss])

	const perform = useCallback(
		(action: () => void) => {
			deferAction(action)
			dismiss()
		},
		[deferAction, dismiss],
	)

	return (
		<TrueSheet
			ref={ref}
			detents={['auto']}
			cornerRadius={24}
			backgroundColor={colors.elevation.level1}
			dimOpacity={dimOpacity}
			style={{ flex: 1 }}
			onDidDismiss={dismissed}
			onDidPresent={shown}
			scrollableRef={scroll}
		>
			<View style={{ flex: 1 }}>
				<ScrollView
					ref={scroll}
					style={{ marginTop: 32, flex: 1 }}
					keyboardShouldPersistTaps='handled'
				>
					{/* 只传递动作回调，渲染时不会调用 perform 或读取原生 ref。 */}
					{/* oxlint-disable-next-line react-hooks/refs */}
					{children(perform)}
				</ScrollView>
			</View>
		</TrueSheet>
	)
}
