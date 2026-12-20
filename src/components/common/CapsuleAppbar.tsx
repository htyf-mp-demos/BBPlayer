import jssdk from '@htyf-mp/js-sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useWindowDimensions, type LayoutRectangle } from 'react-native'
import { Appbar } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { titleWidth } from '../../capsule'

/** 原版 Paper 标题栏；只约束与胶囊相交的标题，不为正文预留空白行。放在窗口页根节点。 */
export function CapsuleAppbar({
	title,
	onBack,
}: {
	title: string
	onBack: () => void
}) {
	const { width, height, fontScale } = useWindowDimensions()
	const insets = useSafeAreaInsets()
	const bar = useRef<LayoutRectangle | undefined>(undefined)
	const content = useRef<LayoutRectangle | undefined>(undefined)

	const capsule = useRef<
		ReturnType<typeof jssdk.getMenuButtonBoundingClientRect> | undefined
	>(undefined)

	const [available, setAvailable] = useState<number>()
	const horizontal = Math.max(insets.left, insets.right)

	const measure = useCallback(() => {
		if (!bar.current || !content.current) return
		const x = horizontal + bar.current.x + content.current.x
		const y = bar.current.y + content.current.y
		setAvailable(
			titleWidth(
				{
					left: x,
					top: y,
					right: x + content.current.width,
					bottom: y + content.current.height,
				},
				capsule.current,
			),
		)
	}, [horizontal])

	useEffect(() => {
		let active = true
		capsule.current = jssdk.getMenuButtonBoundingClientRect()
		measure()
		jssdk
			.getMenuButtonBoundingClientRectAsync?.()
			.then((rect) => {
				if (!active) return
				capsule.current = rect
				measure()
			})
			.catch(() => {})

		return () => {
			active = false
		}
	}, [width, height, fontScale, insets.top, measure])

	return (
		<Appbar.Header
			elevated
			onLayout={(event) => {
				bar.current = event.nativeEvent.layout
				measure()
			}}
		>
			<Appbar.BackAction
				accessibilityLabel='返回'
				onPress={onBack}
			/>
			<Appbar.Content
				title={title}
				titleStyle={{ maxWidth: available }}
				onLayout={(event) => {
					content.current = event.nativeEvent.layout
					measure()
				}}
			/>
		</Appbar.Header>
	)
}
