import Clipboard from '@react-native-clipboard/clipboard'
import { memo, useMemo, useState, type ComponentProps } from 'react'
import { StyleSheet, View } from 'react-native'
import {
	Avatar,
	Divider,
	Text,
	TouchableRipple,
	useTheme,
} from 'react-native-paper'

import { ResumeCard } from '../../../../../../../github/BBPlayer/apps/mobile/src/features/playlist/resume/ResumeCard'
import {
	formatDurationToText,
	formatRelativeTime,
} from '../../../../../../../github/BBPlayer/apps/mobile/src/utils/time'
import ExpandableText from '../../../components/common/ExpandableText'
import CoverWithPlaceHolder from '../../../components/common/SourceArtwork'
import Button from '../../../components/common/SourceButton'
import IconButton from '../../../components/common/SourceIconButton'
import { useResponsiveLayout } from '../../../hooks/ui/useResponsiveLayout'

interface PlaylistAuthor {
	name: string
	source: 'bilibili'
	remoteId?: number
}

export interface PlaylistHeaderData {
	id: string
	title: string
	type:
		| 'local'
		| 'dynamic'
		| 'favorite'
		| 'collection'
		| 'series'
		| 'multi_page'
	itemCount: number
	validTrackCount: number
	coverUrl?: string
	description?: string
	lastSyncedAt?: number
	author?: PlaylistAuthor
	shareId?: string
	shareRole?: 'owner' | 'editor' | 'subscriber'
}

export interface SharedPlaylistMember {
	accountId: string
	name: string
	role: 'owner' | 'editor' | 'subscriber'
	avatarUrl?: string
}

interface PlaylistHeaderProps {
	playlist: PlaylistHeaderData
	totalDuration?: number
	onClickPlayAll: () => void
	/** 多 P 视频的续播卡片内容，没有时不显示卡片 */
	resumeCard?: ComponentProps<typeof ResumeCard>['info']
	onClickResume?: () => void
	onClickSync: () => void
	onClickCopyToLocalPlaylist: () => void
	/** 当作者为 bilibili 时触发。可选，未提供时仅视觉提示不响应 */
	onPressAuthor?: (author: PlaylistAuthor) => void
	sidebar?: boolean
	onClickDownloadAll: () => void
	onMessage: (message: string) => void
	shareMembers?: SharedPlaylistMember[]
	onPressShareMember?: () => void
	primaryButtonColor?: string
	primaryButtonTextColor?: string
	secondaryButtonContainerColor?: string
	secondaryButtonIconColor?: string
}

interface SubtitlePieces {
	isLocal: boolean
	authorName?: string
	authorClickable: boolean
	countText: string
	syncLine?: string // 带“最后同步：xxx”的整行
}

// 三元运算符过于难懂，还是用函数好一些
function buildSubtitlePieces(
	playlist: PlaylistHeaderData,
	totalDuration: number | undefined,
): SubtitlePieces {
	const isLocal = playlist.type === 'local' || playlist.type === 'dynamic'

	const countRaw =
		playlist.validTrackCount !== playlist.itemCount
			? `${playlist.itemCount}\u2009首\u2009(\u2009${playlist.itemCount - playlist.validTrackCount}\u2009首失效) `
			: `${playlist.itemCount}\u2009首`

	let countText = `${countRaw}歌曲`

	if (totalDuration !== undefined) {
		countText += `\u2009•\u2009共\u2009${formatDurationToText(totalDuration)}`
	}

	const authorName = !isLocal
		? (playlist.author?.name ?? '未知作者')
		: undefined

	const authorClickable =
		!!authorName && !isLocal && playlist.author?.source === 'bilibili'

	const syncLine = !isLocal
		? `最后同步：${
				playlist.lastSyncedAt
					? formatRelativeTime(playlist.lastSyncedAt)
					: '未知'
			}`
		: undefined

	return { isLocal, authorName, authorClickable, countText, syncLine }
}

/**
 * 播放列表头部组件。
 */
export const PlaylistHeader = memo(function PlaylistHeader({
	playlist,
	totalDuration,
	onClickPlayAll,
	resumeCard,
	onClickResume,
	onClickSync,
	onClickCopyToLocalPlaylist,
	onPressAuthor,
	sidebar = false,
	onClickDownloadAll,
	onMessage,
	shareMembers,
	onPressShareMember,
	primaryButtonColor,
	primaryButtonTextColor,
	secondaryButtonContainerColor,
	secondaryButtonIconColor,
}: PlaylistHeaderProps) {
	const showResumeCard = !!resumeCard && !!onClickResume
	const [showFullTitle, setShowFullTitle] = useState(false)
	const { isCompact } = useResponsiveLayout()
	const coverSize = sidebar ? 220 : isCompact ? 88 : 120
	const { colors } = useTheme()

	const { isLocal, authorName, authorClickable, countText, syncLine } = useMemo(
		() => buildSubtitlePieces(playlist, totalDuration),
		[playlist, totalDuration],
	)

	let subscriberOwner: SharedPlaylistMember | undefined

	if (shareMembers) {
		subscriberOwner = shareMembers.find((m) => m.role === 'owner')

		if (!subscriberOwner) {
			subscriberOwner = shareMembers[0]
		}
	}

	if (!playlist.title) return null

	return (
		<View style={styles.container}>
			{/* 顶部信息 */}
			<View
				style={[
					styles.headerContainer,
					sidebar && styles.sidebarHeaderContainer,
				]}
			>
				<CoverWithPlaceHolder
					id={playlist.id}
					cover={playlist.coverUrl}
					title={playlist.title}
					size={coverSize}
				/>

				<View
					style={[
						styles.headerTextContainer,
						sidebar && styles.sidebarHeaderTextContainer,
					]}
				>
					<TouchableRipple
                        testID='playlist-title' accessibilityRole='button' accessibilityLabel={playlist.title}
						onPress={() => setShowFullTitle(!showFullTitle)}
						onLongPress={() => {
							try {
								Clipboard.setString(playlist.title)
								onMessage('已复制标题到剪贴板')
							} catch {
								onMessage('复制失败')
							}
						}}
					>
						<Text
							variant='titleLarge'
							style={[styles.title, sidebar && styles.centeredText]}
							numberOfLines={showFullTitle ? undefined : 2}
						>
							{playlist.title}
						</Text>
					</TouchableRipple>

					<Text
						variant='bodySmall'
						style={[styles.subtitle, sidebar && styles.centeredText]}
						numberOfLines={3}
					>
						{isLocal ? (
							<>
								{playlist.shareId && playlist.shareRole && (
									<>
										<Text style={{ color: colors.primary, fontWeight: 'bold' }}>
											{playlist.shareRole === 'owner'
												? '所有者'
												: playlist.shareRole === 'editor'
													? '编辑者'
													: '订阅者'}
										</Text>
										{'\n'}
									</>
								)}
								{countText}
							</>
						) : (
							<>
								{/* 作者名 */}
								{'创建者：'}
								<Text
									testID='playlist-author'
									variant='bodySmall'
									onPress={
										authorClickable && playlist.author
											? () => onPressAuthor?.(playlist.author!)
											: undefined
									}
									style={{
										textDecorationLine: authorClickable ? 'underline' : 'none',
									}}
								>
									{authorName}
								</Text>
								{'\n'}
								{countText}
								{syncLine ? '\n' : ''}
								{syncLine}
							</>
						)}
					</Text>

					{playlist.shareId && shareMembers && shareMembers.length > 0 && (
						<TouchableRipple
							testID='playlist-share-members'
							onPress={
								onPressShareMember && playlist.shareRole !== 'subscriber'
									? onPressShareMember
									: undefined
							}
							style={{
								marginTop: 8,
								alignSelf: sidebar ? 'center' : 'flex-start',
								borderRadius: 16,
							}}
						>
							<View style={styles.shareInfoRow}>
								{playlist.shareRole === 'subscriber' && subscriberOwner ? (
									<>
										<View
											style={[
												styles.avatarWrapper,
												{ borderColor: colors.background },
											]}
										>
											{subscriberOwner.avatarUrl ? (
												<Avatar.Image
													size={24}
													source={{ uri: subscriberOwner.avatarUrl }}
												/>
											) : (
												<Avatar.Text
													size={24}
													label={subscriberOwner.name.slice(0, 1)}
												/>
											)}
										</View>
										<Text
											variant='bodySmall'
											style={{
												marginLeft: 6,
												color: colors.onSurfaceVariant,
											}}
										>
											{subscriberOwner.name}
										</Text>
									</>
								) : (
									<>
										{shareMembers.slice(0, 3).map((member, index) => (
											<View
												key={member.accountId}
												style={[
													styles.avatarWrapper,
													{
														marginLeft: index === 0 ? 0 : -8,
														zIndex: 5 - index,
														borderColor: colors.background,
													},
												]}
											>
												{member.avatarUrl ? (
													<Avatar.Image
														size={24}
														source={{ uri: member.avatarUrl }}
													/>
												) : (
													<Avatar.Text
														size={24}
														label={member.name.slice(0, 1)}
													/>
												)}
											</View>
										))}
										{shareMembers.length > 5 && (
											<View
												style={[
													styles.avatarWrapper,
													{
														marginLeft: -8,
														zIndex: 0,
														borderColor: colors.background,
														backgroundColor: colors.surfaceVariant,
														width: 28,
														height: 28,
														justifyContent: 'center',
														alignItems: 'center',
													},
												]}
											>
												<Text
													variant='labelSmall'
													style={{ fontSize: 10 }}
												>
													+{shareMembers.length - 3}
												</Text>
											</View>
										)}
										<Text
											variant='bodySmall'
											style={{ marginLeft: 6, color: colors.onSurfaceVariant }}
										>
											{shareMembers.length} 位协作者
										</Text>
									</>
								)}
							</View>
						</TouchableRipple>
					)}
				</View>
			</View>

			{/* 操作按钮 */}
			<View
				style={[
					styles.actionsContainer,
					sidebar && styles.sidebarActionsContainer,
					{ marginBottom: playlist.description || showResumeCard ? 0 : 16 },
				]}
			>
				<View
					style={[styles.actionButtons, sidebar && styles.sidebarActionButtons]}
				>
					<Button
						mode='contained'
						icon='play'
						style={sidebar && styles.sidebarPlayAll}
						onPress={() => onClickPlayAll()}
						testID='playlist-play-all'
						buttonColor={primaryButtonColor}
						textColor={primaryButtonTextColor}
					>
						播放全部
					</Button>

					{playlist.type !== 'local' && playlist.type !== 'dynamic' && (
						<IconButton
							mode='contained'
							icon='sync'
							size={20}
							onPress={onClickSync}
							testID='playlist-sync'
 accessibilityLabel='同步 B 站歌单'
							containerColor={secondaryButtonContainerColor}
							iconColor={secondaryButtonIconColor}
						/>
					)}

					<IconButton
						mode='contained'
						icon='content-copy'
						size={20}
						onPress={onClickCopyToLocalPlaylist}
						testID='playlist-copy'
 accessibilityLabel='复制播放列表'
						containerColor={secondaryButtonContainerColor}
						iconColor={secondaryButtonIconColor}
					/>
					<IconButton
						mode='contained'
						icon='download'
						size={20}
						onPress={onClickDownloadAll}
						testID='playlist-download'
 accessibilityLabel='下载全部'
						containerColor={secondaryButtonContainerColor}
						iconColor={secondaryButtonIconColor}
					/>
				</View>
			</View>

			{resumeCard && onClickResume && (
				<View
					style={[
						styles.resumeCard,
						sidebar && styles.sidebarResumeCard,
						{ marginBottom: playlist.description ? 0 : 16 },
					]}
				>
					<ResumeCard
						info={resumeCard}
						onPress={onClickResume}
						containerColor={secondaryButtonContainerColor}
						contentColor={secondaryButtonIconColor}
					/>
				</View>
			)}

			{/* 描述 */}
			{!!playlist.description && (
				<View style={sidebar ? styles.sidebarDescription : styles.description}>
					<ExpandableText
						text={playlist.description}
						lines={3}
						expandLabel='展开简介'
						collapseLabel='收起简介'
					/>
				</View>
			)}

			{!sidebar && <Divider />}
		</View>
	)
})

const styles = StyleSheet.create({
	container: {
		position: 'relative',
		flexDirection: 'column',
	},
	headerContainer: {
		flexDirection: 'row',
		margin: 16,
		alignItems: 'center',
	},
	sidebarHeaderContainer: {
		flexDirection: 'column',
		marginHorizontal: 24,
		marginTop: 24,
		gap: 8,
	},
	headerTextContainer: {
		marginLeft: 16,
		flex: 1,
		justifyContent: 'center',
		marginVertical: 8,
	},
	sidebarHeaderTextContainer: {
		marginLeft: 0,
		flex: 0,
		alignSelf: 'stretch',
		alignItems: 'center',
	},
	centeredText: {
		textAlign: 'center',
	},
	title: {
		fontWeight: 'bold',
		marginBottom: 8,
	},
	subtitle: {
		fontWeight: '100',
		lineHeight: 18,
	},
	shareInfoRow: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	avatarWrapper: {
		borderWidth: 2,
		borderRadius: 16,
	},
	actionsContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'flex-start',
		marginHorizontal: 16,
	},
	actionButtons: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 8,
		alignItems: 'center',
	},
	sidebarActionsContainer: {
		marginHorizontal: 24,
	},
	sidebarActionButtons: {
		flex: 1,
		justifyContent: 'center',
	},
	resumeCard: {
		marginTop: 12,
		marginHorizontal: 16,
	},
	sidebarResumeCard: {
		marginHorizontal: 24,
	},
	sidebarPlayAll: {
		width: '100%',
	},
	description: {
		margin: 16,
	},
	sidebarDescription: {
		marginHorizontal: 24,
		marginVertical: 16,
	},
})
