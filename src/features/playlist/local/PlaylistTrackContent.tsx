import type { ReactNode } from 'react'
import { Easing, StyleSheet, View } from 'react-native'
import { Checkbox, Icon, Text, useTheme } from 'react-native-paper'
import TextTicker from 'react-native-text-ticker'

import type { DownloadState } from '../../../downloads/service'

/** LocalPlaylistItem 的序号、封面、Paper 字体和下载状态；点击、拖动与存储留在调用层。 */
export function PlaylistTrackContent({
	index,
	selected,
	selectMode,
	title,
	author,
	duration,
	mainTitle,
	artwork,
	state,
}: {
	index: number
	selected: boolean
	selectMode: boolean
	title: string
	author: string
	duration: string
	mainTitle?: string
	artwork: ReactNode
	state?: DownloadState
}) {
	const { colors, fonts } = useTheme()

	return (
		<>
			<View style={styles.index}>
				{selectMode ? (
					<View pointerEvents='none'>
						<Checkbox.Android status={selected ? 'checked' : 'unchecked'} />
					</View>
				) : (
					<Text
						variant='bodyMedium'
						style={{ color: colors.onSurfaceVariant }}
					>
						{index + 1}
					</Text>
				)}
			</View>
			{artwork}
			<View style={styles.title}>
				<Text
					variant='bodySmall'
					numberOfLines={selectMode ? 1 : undefined}
				>
					{title}
				</Text>
				<View style={styles.details}>
					{author ? (
						<>
							<Text
								variant='bodySmall'
								numberOfLines={1}
							>
								{author}
							</Text>
							<Text
								variant='bodySmall'
								style={styles.dot}
							>
								•
							</Text>
						</>
					) : null}
					<Text variant='bodySmall'>{duration}</Text>
					{state ? (
						<View style={{ paddingLeft: 4 }}>
							<Icon
								size={12}
								source={
									state === 'completed'
										? 'check-circle-outline'
										: state === 'failed'
											? 'alert-circle-outline'
											: 'help-circle-outline'
								}
								color={
									state === 'completed'
										? colors.primary
										: state === 'failed'
											? colors.error
											: colors.onSurfaceVariant
								}
							/>
						</View>
					) : null}
				</View>
				{!selectMode && mainTitle ? (
					<TextTicker
						style={{ ...fonts.bodySmall }}
						loop
						animationType='scroll'
						duration={130 * mainTitle.length}
						easing={(value) => Easing.linear(value)}
					>
						{mainTitle}
					</TextTicker>
				) : null}
			</View>
		</>
	)
}

const styles = StyleSheet.create({
	index: {
		width: 35,
		marginRight: 8,
		alignItems: 'center',
		justifyContent: 'center',
	},
	title: { marginLeft: 12, flex: 1, marginRight: 4 },
	details: {
		flexDirection: 'row',
		alignItems: 'center',
		marginTop: 2,
		flexWrap: 'wrap',
	},
	dot: { marginHorizontal: 4 },
})
