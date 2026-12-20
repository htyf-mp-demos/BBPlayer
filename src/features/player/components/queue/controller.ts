/** 原版 PlayerQueueSheetStore 的单例开关；仅控制队列界面，不另建播放状态。 */
let visible = false
const listeners = new Set<() => void>()

export function readPlayerQueueVisible() {
	return visible
}

export function subscribePlayerQueue(listener: () => void) {
	listeners.add(listener)

	return () => {
		listeners.delete(listener)
	}
}

export function openPlayerQueue() {
	if (visible) return
	visible = true

	for (const listener of listeners) listener()
}

export function closePlayerQueue() {
	if (!visible) return
	visible = false

	for (const listener of listeners) listener()
}
