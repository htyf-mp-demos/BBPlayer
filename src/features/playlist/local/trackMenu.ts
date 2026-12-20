import type { DownloadState } from '../../../downloads/service'

export interface TrackMenuActions {
	playNext: () => void
	addToPlaylist: () => void
	viewDetails: () => void
	viewUploader: () => void
	download: () => void
	copyCover: () => void
	editMetadata: () => void
	deleteTrack: () => void
}

export interface TrackMenuItem {
	title: string
	testID: string
	icon: string
	onPress: () => void
	isHighFreq?: boolean
	danger?: boolean
}

/** 保留 useLocalPlaylistMenu 的文案、顺序与条件，原生 SF Symbols 适配至宿主 Paper 图标。 */
export function localTrackMenu({
	playlistType,
	isReadOnly,
	isBilibili,
	downloadState,
	actions,
}: {
	playlistType: string
	isReadOnly: boolean
	isBilibili: boolean
	downloadState?: DownloadState
	actions: TrackMenuActions
}): TrackMenuItem[] {
	const items: TrackMenuItem[] = [
		{
			title: '下一首播放',
			testID: 'track-menu-play-next',
			icon: 'skip-next-circle-outline',
			onPress: actions.playNext,
			isHighFreq: true,
		},
		{
			title: '添加到本地歌单',
			testID: 'track-menu-add-to-playlist',
			icon: 'playlist-plus',
			onPress: actions.addToPlaylist,
			isHighFreq: true,
		},
	]

	if (isBilibili)
		items.push(
			{
				title: '查看详细信息',
				testID: 'track-menu-view-details',
				icon: 'file-document-outline',
				onPress: actions.viewDetails,
			},
			{
				title: '查看 up 主作品',
				testID: 'track-menu-view-uploader',
				icon: 'account-circle-outline',
				onPress: actions.viewUploader,
			},
			{
				title: downloadState === 'completed' ? '删除缓存' : '缓存音频',
				testID: 'track-menu-download',
				icon:
					downloadState === 'completed'
						? 'trash-can-outline'
						: 'download-circle-outline',
				onPress: actions.download,
				isHighFreq: true,
			},
		)
	items.push(
		{
			title: '复制封面链接',
			testID: 'track-menu-copy-cover',
			icon: 'link',
			onPress: actions.copyCover,
		},
		{
			title: '编辑信息',
			testID: 'track-menu-edit-metadata',
			icon: 'pencil-outline',
			onPress: actions.editMetadata,
		},
	)

	if (playlistType === 'local' && !isReadOnly)
		items.push({
			title: '删除歌曲',
			testID: 'track-menu-delete',
			icon: 'trash-can-outline',
			onPress: actions.deleteTrack,
			danger: true,
		})

	return items
}
