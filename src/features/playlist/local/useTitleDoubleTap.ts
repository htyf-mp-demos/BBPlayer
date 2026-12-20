import { useCallback, useRef } from 'react'

/** 原版 useDoubleTapScrollToTop 的 300ms 判定；列表滚动能力由当前页面提供。 */
export function useTitleDoubleTap(scrollToTop: () => void | Promise<void>) {
	const lastTap = useRef(0)

	return useCallback(async () => {
		const now = Date.now()

		if (now - lastTap.current < 300) {
			await scrollToTop()
			lastTap.current = 0
		} else lastTap.current = now
	}, [scrollToTop])
}
