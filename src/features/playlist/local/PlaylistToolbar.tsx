import jssdk from '@htyf-mp/js-sdk'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { Appbar } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { titleWidth } from '../../../capsule'

/** 原版 Paper Appbar；整行避让宿主胶囊，操作和标题保持同一行。需位于窗口页根节点。 */
export function PlaylistToolbar({
	title,
	onBack,
	onTitlePress,
	selectionMode = false,
	children,
}: {
	title: string
	onBack: () => void
	onTitlePress?: () => void
	selectionMode?: boolean
	children: ReactNode
}) {
	const { width, height, fontScale } = useWindowDimensions()
	const insets = useSafeAreaInsets()
	const bounds = useRef<Parameters<typeof titleWidth>[0] | undefined>(undefined)

	const capsule = useRef<
		ReturnType<typeof jssdk.getMenuButtonBoundingClientRect> | undefined
	>(undefined)

	const [available, setAvailable] = useState<number>()

	// 胶囊挤占单行空间时，仅将相关多选操作组换行，保证计数可读、触摸区域完整。
	// 48 是返回按钮占位，4 × 52 是四个源操作按钮，128 是计数标题所需宽度。
	const wrapActions =
		selectionMode && available !== undefined && available < 48 + 4 * 52 + 128

	const measure = useCallback(() => {
		if (bounds.current)
			setAvailable(titleWidth(bounds.current, capsule.current))
	}, [])

	useEffect(() => {
		let active = true
		capsule.current = jssdk.getMenuButtonBoundingClientRect()
		measure()
		jssdk
			.getMenuButtonBoundingClientRectAsync?.()
			.then((rect) => {
				if (active) {
					capsule.current = rect
					measure()
				}
			})
			.catch(() => {})

		return () => {
			active = false
		}
	}, [width, height, fontScale, measure])

	return (
		<View
			onLayout={({ nativeEvent: { layout } }) => {
				bounds.current = {
					left: layout.x + insets.left,
					top: layout.y,
					right: layout.x + layout.width - insets.right,
					bottom: layout.y + layout.height,
				}
				measure()
			}}
			style={{ paddingLeft: insets.left, paddingRight: insets.right }}
		>
			<Appbar.Header
				elevated
				statusBarHeight={insets.top}
				style={{ backgroundColor: 'transparent', width: available }}
			>
				<Appbar.BackAction
					accessibilityLabel='返回'
					onPress={onBack}
				/>
				<Appbar.Content
					title={title}
					onPress={onTitlePress}
				/>
				{!wrapActions ? children : null}
			</Appbar.Header>
			{wrapActions ? (
				<View
					style={{
						minHeight: 56,
						flexDirection: 'row',
						alignItems: 'center',
						paddingHorizontal: 8,
					}}
				>
					{children}
				</View>
			) : null}
		</View>
	)
}
