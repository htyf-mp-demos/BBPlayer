import type { ComponentRef, ReactNode, Ref } from 'react'
import {
	ScrollView,
	StyleSheet,
	View,
	type ScrollViewProps,
} from 'react-native'
import { useTheme } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useNowPlayingBarSpace } from '../../../components/now-playing/pageConfiguration'
import { useResponsiveLayout } from '../../../hooks/ui/useResponsiveLayout'

/** PlaylistDetailLayout 的头部／列表分栏；标题栏在两栏之外，列表与头部各自滚动。 */
export function PlaylistDetailPage({
	toolbar,
	search,
	sidebar,
	children,
	scrollRef,
	onScroll,
	onLayout,
	onContentSizeChange,
	backgroundColor,
}: {
	backgroundColor?: string
	toolbar: ReactNode
	search?: ReactNode
	sidebar: ReactNode
	children: ReactNode
	scrollRef?: Ref<ComponentRef<typeof ScrollView>>
	onScroll?: ScrollViewProps['onScroll']
	onLayout?: ScrollViewProps['onLayout']
	onContentSizeChange?: ScrollViewProps['onContentSizeChange']
}) {
	const { width, isTwoPane } = useResponsiveLayout()
	const insets = useSafeAreaInsets()
	const nowPlayingSpace = useNowPlayingBarSpace()
	const { colors } = useTheme()
	const paneWidth = Math.min(400, Math.max(300, width * 0.3))

	return (
		<View
			style={[
				styles.fill,
				{ backgroundColor: backgroundColor ?? colors.background },
			]}
		>
			{toolbar}
			{search}
			<View style={[styles.fill, isTwoPane && styles.row]}>
				{isTwoPane ? (
					<>
						<ScrollView
							style={{ width: paneWidth, flexGrow: 0 }}
							contentContainerStyle={{
								paddingBottom: insets.bottom + 16 + nowPlayingSpace,
							}}
							showsVerticalScrollIndicator={false}
							testID='playlist-detail-pane'
						>
							{sidebar}
						</ScrollView>
						<View
							style={{
								width: StyleSheet.hairlineWidth,
								backgroundColor: colors.outlineVariant,
							}}
						/>
					</>
				) : null}
				<ScrollView
					ref={scrollRef}
					style={styles.fill}
					onScroll={onScroll}
					onLayout={onLayout}
					onContentSizeChange={onContentSizeChange}
					scrollEventThrottle={16}
					keyboardShouldPersistTaps='handled'
					showsVerticalScrollIndicator={false}
					contentContainerStyle={{
						paddingBottom: insets.bottom + nowPlayingSpace,
					}}
				>
					{!isTwoPane ? sidebar : null}
					{children}
				</ScrollView>
			</View>
		</View>
	)
}

const styles = StyleSheet.create({
	fill: { flex: 1, minWidth: 0 },
	row: { flexDirection: 'row' },
})
