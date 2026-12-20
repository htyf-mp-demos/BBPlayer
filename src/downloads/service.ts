import type { Part, VideoResult } from '../bilibili'

export type DownloadState =
	| 'queued'
	| 'downloading'
	| 'completed'
	| 'failed'
	| 'stopped'

export interface DownloadTask {
	id: string
	video: VideoResult
	part: Part
	state: DownloadState
	bytes: number
	total: number
	error?: string
	createdAt: number
}

interface DownloadOperation {
	controller: AbortController
	stop?: () => void
}

export interface DownloadDependencies {
	read(): DownloadTask[]
	write(tasks: DownloadTask[]): void
	directory: string
	mkdir(path: string): Promise<void>
	exists(path: string): Promise<boolean>
	unlink(path: string): Promise<void>
	move(from: string, to: string): Promise<void>
	removeExtra?(id: string): Promise<void>
	resolve(
		video: VideoResult,
		part: Part,
		signal: AbortSignal,
	): Promise<string[]>
	download(
		url: string,
		path: string,
		progress: (bytes: number, total: number) => void,
	): {
		promise: Promise<{ statusCode: number; bytesWritten: number }>
		stop(): void
	}
}

/** 下载索引只记录可验证的 BV/CID；文件名完全由这两个值生成。 */
export function downloadId(video: VideoResult, part: Part) {
	if (
		!/^BV[0-9a-zA-Z]+$/.test(video.bvid) ||
		!Number.isSafeInteger(part.cid) ||
		part.cid <= 0
	)
		throw new Error('视频或分 P 编号无效')

	return `${video.bvid}_${part.cid}`
}

export function createDownloadService(deps: DownloadDependencies) {
	let tasks = deps
		.read()
		.filter((task) => {
			try {
				return task.id === downloadId(task.video, task.part)
			} catch {
				return false
			}
		})
		.map((task) =>
			task.state === 'queued' || task.state === 'downloading'
				? { ...task, state: 'stopped' as const, error: '下载被中断，可重试' }
				: task,
		)

	deps.write(tasks)
	const listeners = new Set<() => void>()
	const removing = new Set<string>()

	const active = new Map<string, DownloadOperation>()

	let parallelism = 1

	const publish = () => {
		deps.write(tasks)
		listeners.forEach((listener) => listener())
	}

	const change = (id: string, update: Partial<DownloadTask>) => {
		tasks = tasks.map((task) =>
			task.id === id ? { ...task, ...update } : task,
		)
		publish()
	}

	const path = (id: string) => `${deps.directory}/${id}.m4a`
	const temp = (id: string) => `${deps.directory}/${id}.part`

	const removeIfExists = async (file: string) => {
		if (await deps.exists(file)) await deps.unlink(file)
	}

	function pump() {
		while (active.size < parallelism) {
			const task = tasks.find(
				(item) =>
					item.state === 'queued' &&
					!removing.has(item.id) &&
					!active.has(item.id),
			)

			if (!task) break
			void run(task)
		}
	}

	async function run(task: DownloadTask) {
		const controller = new AbortController()

		const operation: DownloadOperation = {
			controller,
		}

		active.set(task.id, operation)
		change(task.id, {
			state: 'downloading',
			bytes: 0,
			total: 0,
			error: undefined,
		})

		try {
			await deps.mkdir(deps.directory)
			await removeIfExists(temp(task.id))
			const urls = await deps.resolve(task.video, task.part, controller.signal)

			if (!urls.length) throw new Error('没有可下载的音频地址')
			let lastError: unknown
			let downloaded = false

			for (const url of urls) {
				if (controller.signal.aborted) throw new Error('下载已停止')

				try {
					const job = deps.download(url, temp(task.id), (bytes, total) => {
						if (!controller.signal.aborted) change(task.id, { bytes, total })
					})

					operation.stop = () => job.stop()
					const result = await job.promise
					operation.stop = undefined

					if (controller.signal.aborted) throw new Error('下载已停止')

					if (
						result.statusCode < 200 ||
						result.statusCode >= 300 ||
						result.bytesWritten <= 0
					)
						throw new Error(`下载失败（HTTP ${result.statusCode}）`)
					await removeIfExists(path(task.id))
					await deps.move(temp(task.id), path(task.id))

					if (controller.signal.aborted) {
						await removeIfExists(path(task.id))
						throw new Error('下载已停止')
					}

					change(task.id, {
						state: 'completed',
						bytes: result.bytesWritten,
						total: result.bytesWritten,
						error: undefined,
					})
					downloaded = true
					break
				} catch (error) {
					operation.stop = undefined
					lastError = error
					await removeIfExists(temp(task.id))
				}
			}

			if (!downloaded) throw lastError ?? new Error('下载失败')
		} catch (error) {
			await removeIfExists(temp(task.id)).catch(() => {})
			change(task.id, {
				state: controller.signal.aborted ? 'stopped' : 'failed',
				error: controller.signal.aborted
					? '下载已停止'
					: error instanceof Error
						? error.message
						: '下载失败',
			})
		} finally {
			active.delete(task.id)
			pump()
		}
	}

	function enqueue(video: VideoResult, part: Part) {
		const id = downloadId(video, part)

		if (removing.has(id)) throw new Error('任务正在删除')
		const existing = tasks.find((item) => item.id === id)

		if (
			existing?.state === 'completed' ||
			existing?.state === 'queued' ||
			existing?.state === 'downloading'
		)
			return false

		if (existing)
			change(id, {
				video,
				part,
				state: 'queued',
				error: undefined,
				bytes: 0,
				total: 0,
			})
		else {
			tasks = [
				...tasks,
				{
					id,
					video,
					part,
					state: 'queued',
					bytes: 0,
					total: 0,
					createdAt: Date.now(),
				},
			]
			publish()
		}

		pump()

		return true
	}

	return {
		setParallelism(value: number) {
			if (![1, 2, 3, 6].includes(value)) throw new Error('下载数量设置无效')
			parallelism = value
			pump()
		},
		snapshot: () => tasks,
		subscribe(listener: () => void) {
			listeners.add(listener)

			return () => {
				listeners.delete(listener)
			}
		},
		enqueue,
		/** 原版 downloadTrack：完整文件存在时复用；丢失后允许重新排队。 */
		async downloadTrack(video: VideoResult, part: Part, signal?: AbortSignal) {
			const id = downloadId(video, part)

			if (signal?.aborted) return false

			if (removing.has(id)) throw new Error('任务正在删除')
			const previous = tasks.find((task) => task.id === id)

			if (previous?.state === 'completed') {
				const exists = await deps.exists(path(id))

				// 文件检查期间若任务已被删除、停止或重新排队，不覆盖后来的操作。
				if (
					tasks.find((task) => task.id === id) !== previous ||
					removing.has(id) ||
					signal?.aborted
				)
					return false

				if (exists) return false
				change(id, {
					video,
					part,
					state: 'queued',
					error: undefined,
					bytes: 0,
					total: 0,
				})
				pump()

				return true
			}

			return enqueue(video, part)
		},
		enqueueMany(video: VideoResult, parts: Part[]) {
			const entries = parts.map((part) => ({
				id: downloadId(video, part),
				part,
			}))

			const byId = new Map(tasks.map((task) => [task.id, task]))

			for (const { id, part } of entries) {
				if (removing.has(id)) continue
				const existing = byId.get(id)

				if (!existing)
					byId.set(id, {
						id,
						video,
						part,
						state: 'queued',
						bytes: 0,
						total: 0,
						createdAt: Date.now(),
					})
				else if (existing.state === 'failed' || existing.state === 'stopped')
					byId.set(id, {
						...existing,
						state: 'queued',
						bytes: 0,
						total: 0,
						error: undefined,
					})
			}

			tasks = [...byId.values()]
			publish()
			pump()
		},
		retryAll() {
			tasks = tasks.map((task) =>
				!removing.has(task.id) &&
				(task.state === 'failed' || task.state === 'stopped')
					? { ...task, state: 'queued', bytes: 0, total: 0, error: undefined }
					: task,
			)
			publish()
			pump()
		},
		stop(id: string) {
			const operation = active.get(id)

			if (operation) {
				operation.controller.abort()
				operation.stop?.()
			} else if (
				tasks.some((task) => task.id === id && task.state === 'queued')
			)
				change(id, { state: 'stopped', error: '下载已停止' })
		},
		async remove(id: string) {
			if (active.has(id)) throw new Error('请先停止当前下载')

			if (!tasks.some((task) => task.id === id)) return

			if (removing.has(id)) throw new Error('任务正在删除')
			removing.add(id)

			try {
				await removeIfExists(path(id))
				await removeIfExists(temp(id))
				tasks = tasks.filter((task) => task.id !== id)
				publish()
				await deps.removeExtra?.(id)
			} finally {
				removing.delete(id)
				pump()
			}
		},
		async localUri(video: VideoResult, part: Part) {
			const id = downloadId(video, part)

			if (!tasks.some((task) => task.id === id && task.state === 'completed'))
				return undefined

			if (!(await deps.exists(path(id)))) return undefined

			return `file://${path(id)}`
		},
	}
}
