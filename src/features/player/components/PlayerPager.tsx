import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { StyleSheet, View, type NativeSyntheticEvent } from 'react-native'
import type PagerView from 'react-native-pager-view'
import {
	createAnimatedComponent,
	useEvent,
	type SharedValue,
} from 'react-native-reanimated'

const AnimatedPager = lazy(() =>
	import('react-native-pager-view').then((module) => ({
		default: createAnimatedComponent(module.default),
	})),
)

/** 使用模板宿主已有的原生分页器，完整滑动主页面/阅读页并保留两边的组件状态。 */
export function PlayerPager({
	page,
	onSelect,
	progress,
	main,
	reader,
	mode,
}: {
	page: 0 | 1
	onSelect: (page: 0 | 1) => void
	progress: SharedValue<number>
	main: ReactNode
	reader: ReactNode
	mode: 'music' | 'podcast'
}) {
	const ref = useRef<PagerView>(null)
	const settled = useRef(page)

	const onScroll = useEvent<
		NativeSyntheticEvent<{ position: number; offset: number }>
	>(
		(event) => {
			'worklet'
			progress.set(event.position + event.offset)
		},
		['onPageScroll'],
	)

	useEffect(() => {
		if (page !== settled.current) ref.current?.setPage(page)
	}, [page])

	return (
		<Suspense fallback={<View style={styles.fill} />}>
			<AnimatedPager
				key={mode}
				ref={ref}
				testID='player-pager'
				style={styles.fill}
				initialPage={page}
				onPageScroll={onScroll}
				onPageSelected={(event) => {
					const selected = event.nativeEvent.position === 0 ? 0 : 1
					settled.current = selected
					onSelect(selected)
				}}
			>
				<View
					key='main'
					collapsable={false}
					style={styles.fill}
				>
					{main}
				</View>
				<View
					key='reader'
					collapsable={false}
					style={styles.fill}
				>
					{reader}
				</View>
			</AnimatedPager>
		</Suspense>
	)
}

const styles = StyleSheet.create({ fill: { flex: 1, minHeight: 0 } })
