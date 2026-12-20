import { HighFreqButton } from './HighFreqButton'

/** 原版下载按钮的 UI 与反馈；播放器、队列和存储由调用方提供。 */
export function PlayerDownloadButton({
	downloaded,
	onAction,
	onDownload,
	onMessage,
}: {
	downloaded: boolean
	onAction: (action: () => void) => void
	onDownload: () => Promise<void>
	onMessage: (message: string) => void
}) {
	return (
		<HighFreqButton
			icon='download'
			label={downloaded ? '重新下载' : '下载'}
			testID='player-menu-download'
			onPress={() =>
				onAction(() => {
					void onDownload()
						.then(() => onMessage('已添加到下载队列'))
						.catch((cause: unknown) =>
							onMessage(
								`下载音频失败：${cause instanceof Error ? cause.message : '未知错误'}`,
							),
						)
				})
			}
		/>
	)
}
