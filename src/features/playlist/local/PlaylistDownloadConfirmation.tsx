import { SourceAlert } from '../../../components/common/SourceAlert'

/** 下载全部沿用原版 PlaylistHeader 的 Alert；选中下载保留目标已有入口。 */
export function PlaylistDownloadConfirmation({
	selection = false,
	onConfirm,
	onClose,
}: {
	selection?: boolean
	onConfirm: () => void
	onClose: () => void
}) {
	return (
		<SourceAlert
			title={selection ? '下载选中？' : '下载全部？'}
			message={
				selection
					? '是否要下载选中的歌曲？（已下载过的不会重新下载）'
					: '是否要下载该播放列表内的全部歌曲？（已下载过的不会重新下载）'
			}
			confirmText='确定'
			cancelable
			onConfirm={onConfirm}
			onClose={onClose}
		/>
	)
}
