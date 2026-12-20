import { useIsFocused } from '@react-navigation/native'
import { useCardAnimation } from '@react-navigation/stack'
import { useEffect, useRef, type ReactNode } from 'react'

/**
 * JS Stack 会丢弃已 pop 页面发出的 closing 事件，底层页面也没有 opening 事件。
 * Card 保留 next 直到关闭动画完成：已访问页面重新聚焦后，等 next 移除再恢复。
 * 首次进入的页面继续由正常 transitionEnd 处理，避免打开动画未结束时提前显示。
 */
export function BarReturnObserver({
	children,
	routeName,
	onSettled,
}: {
	children: ReactNode
	routeName: string
	onSettled: (routeName: string) => void
}) {
	const focused = useIsFocused()
	const { next } = useCardAnimation()
	const visited = useRef(false)
	const returning = useRef(false)

	useEffect(() => {
		if (focused) {
			returning.current = visited.current
			visited.current = true
		} else returning.current = false
	}, [focused])

	useEffect(() => {
		if (focused && returning.current && !next) {
			returning.current = false
			onSettled(routeName)
		}
	}, [focused, next, routeName, onSettled])

	return children
}
