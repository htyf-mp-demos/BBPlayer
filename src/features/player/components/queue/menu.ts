/** 与 PlayerQueueModal 的菜单顺序、文案和禁用条件一致。 */
export function playerQueueMenu(
	length: number,
	currentIndex: number,
	shuffle: boolean,
	clearing = false,
) {
	return [
		{
			id: 'reverse',
			title: '反序剩余歌曲',
			icon: 'swap-vertical',
			disabled: length === 0 || currentIndex === -1 || shuffle,
		},
		{
			id: 'save',
			title: '保存为播放列表',
			icon: 'content-save-outline',
			disabled: length === 0,
		},
		{
			id: 'clear',
			title: '清空播放队列',
			icon: 'trash-can-outline',
			disabled: clearing || length === 0,
		},
	] as const
}
