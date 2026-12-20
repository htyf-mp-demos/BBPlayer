import type { ReactNode, Ref } from 'react'
import { View } from 'react-native'
import {
	Divider,
	Icon,
	List,
	Text,
	TouchableRipple,
	useTheme,
} from 'react-native-paper'

import {
	SourceActionSheet,
	type SourceActionSheetHandle,
} from '../../../components/common/SourceActionSheet'
import { SquircleSurface } from '../../../components/common/SquircleSurface'

import type { TrackMenuItem } from './trackMenu'

/** LocalTrackList 原生菜单内容；歌曲快照在关闭动画期间保留，动作等 didDismiss 后执行。 */
export function TrackActionSheet({
	visible,
	title,
	artistName,
	artwork,
	items,
	onDismiss,
	controllerRef,
}: {
	visible: boolean
	title: string
	artistName?: string | null
	artwork: ReactNode
	items: TrackMenuItem[]
	onDismiss: () => void
	controllerRef?: Ref<SourceActionSheetHandle>
}) {
	const { colors } = useTheme()
	const highFreqItems = items.filter((item) => item.isHighFreq)
	const normalItems = items.filter((item) => !item.isHighFreq)

	return (
		<SourceActionSheet
			ref={controllerRef}
			visible={visible}
			onDismiss={onDismiss}
			onPresentError={onDismiss}
		>
			{(onAction) => (
				<>
					<View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
						<View
							style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}
						>
							{artwork}
							<View style={{ flex: 1, flexDirection: 'column' }}>
								<Text variant='titleMedium'>{title}</Text>
								<Text
									variant='bodySmall'
									style={{ opacity: 0.6 }}
									numberOfLines={1}
								>
									{artistName ?? '未知艺术家'}
								</Text>
							</View>
						</View>
						<Divider style={{ marginTop: 12 }} />
						{highFreqItems.length ? (
							<View
								style={{
									flexDirection: 'row',
									paddingBottom: 12,
									paddingTop: 16,
									width: '100%',
								}}
							>
								{highFreqItems.map((item) => (
									<SquircleSurface
										key={item.testID}
										radius={16}
										smoothing={0.6}
										style={{ flex: 1, marginHorizontal: 4, overflow: 'hidden' }}
									>
										<TouchableRipple
											accessibilityRole='button'
											accessibilityLabel={item.title}
											testID={item.testID}
											onPress={() => onAction(item.onPress)}
											style={{
												flex: 1,
												backgroundColor: colors.elevation.level2,
											}}
										>
											<View
												style={{
													alignItems: 'center',
													justifyContent: 'center',
													paddingVertical: 16,
													height: 80,
												}}
											>
												<Icon
													source={item.icon}
													size={28}
													color={colors.onSurface}
												/>
												<Text
													variant='labelMedium'
													style={{ marginTop: 8 }}
													numberOfLines={1}
												>
													{item.title}
												</Text>
											</View>
										</TouchableRipple>
									</SquircleSurface>
								))}
							</View>
						) : null}
					</View>
					{normalItems.map((item) => (
						<List.Item
							key={item.testID}
							testID={item.testID}
							accessibilityLabel={item.title}
							title={item.title}
							titleStyle={item.danger ? { color: colors.error } : {}}
							left={(props) => (
								<View
									pointerEvents='none'
									style={[
										props.style,
										{
											width: 40,
											height: 40,
											alignItems: 'center',
											justifyContent: 'center',
										},
									]}
								>
									<Icon
										source={item.icon}
										size={24}
										color={item.danger ? colors.error : colors.onSurface}
									/>
								</View>
							)}
							onPress={() => onAction(item.onPress)}
						/>
					))}
				</>
			)}
		</SourceActionSheet>
	)
}
