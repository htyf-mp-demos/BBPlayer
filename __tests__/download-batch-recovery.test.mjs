import assert from 'node:assert/strict'
import { test } from 'node:test'

import { enqueuePlaylistDownloads } from '../src/downloads/batch.ts'
import { createDownloadService } from '../src/downloads/service.ts'

const video = { bvid: 'BVBatchRecovery', title: '视频', author: '作者' }

const parts = [101, 202].map((cid, i) => ({
	cid,
	page: i + 1,
	part: `分集 ${cid}`,
}))

const tracks = parts.map((part) => ({ ...video, cid: part.cid }))

function fixture({ exists } = {}) {
	const files = new Map([['/app/BVBatchRecovery_202.m4a', 100]])
	const requests = []

	const service = createDownloadService({
		read: () =>
			parts.map((part) => ({
				id: `${video.bvid}_${part.cid}`,
				video,
				part,
				state: 'completed',
				bytes: 100,
				total: 100,
				createdAt: 1,
			})),
		write() {},
		directory: '/app',
		mkdir: async () => {},
		exists: exists ?? (async (path) => files.has(path)),
		unlink: async (path) => {
			files.delete(path)
		},
		move: async (from, to) => {
			files.set(to, files.get(from))
			files.delete(from)
		},
		resolve: async (_video, part) => {
			requests.push(part.cid)

			return [`https://fixture/${part.cid}`]
		},
		download: (_url, path) => {
			files.set(path, 200)

			return {
				promise: Promise.resolve({ statusCode: 200, bytesWritten: 200 }),
				stop() {},
			}
		},
	})

	const deps = {
		getParts: async () => {
			throw new Error('已知记录不应联网读取分 P')
		},
		getKnownPart: (track, cid) =>
			service
				.snapshot()
				.find((task) => task.video.bvid === track.bvid && task.part.cid === cid)
				?.part,
		enqueue: (track, part, signal) =>
			service.downloadTrack(track, part, signal),
	}

	return { service, deps, files, requests }
}

async function settle(service) {
	if (service.snapshot().every((task) => task.state === 'completed')) return
	await new Promise((resolve, reject) => {
		const timeout = setTimeout(() => {
			unsubscribe()
			reject(new Error('下载未完成'))
		}, 1000)

		const unsubscribe = service.subscribe(() => {
			if (service.snapshot().every((task) => task.state === 'completed')) {
				clearTimeout(timeout)
				unsubscribe()
				resolve()
			}
		})
	})
}

void test('批量入口检查真实文件：恢复丢失分 P，复用完整分 P，重复项仅入队一次', async () => {
	const { service, deps, files, requests } = fixture()

	const outcome = await enqueuePlaylistDownloads(
		[...tracks, tracks[0]],
		deps,
		new AbortController().signal,
		() => {},
	)

	await settle(service)
	assert.deepEqual(outcome, {
		added: 1,
		skipped: 2,
		failures: [],
		cancelled: false,
	})
	assert.deepEqual(requests, [101])
	assert.equal(files.get('/app/BVBatchRecovery_101.m4a'), 200)
	assert.equal(files.get('/app/BVBatchRecovery_202.m4a'), 100)
	assert.equal(service.snapshot()[0].part.page, 1)
	assert.equal(service.snapshot()[1].part.page, 2)
})

void test('文件检查期间停止准备，不重新排队也不把取消计为跳过', async () => {
	let release

	const gate = new Promise((resolve) => {
		release = resolve
	})

	const { service, deps, requests } = fixture({ exists: () => gate })
	const controller = new AbortController()

	const work = enqueuePlaylistDownloads(
		tracks,
		deps,
		controller.signal,
		() => {},
	)

	controller.abort()
	release(false)
	const outcome = await work
	assert.deepEqual(outcome, {
		added: 0,
		skipped: 0,
		failures: [],
		cancelled: true,
	})
	assert.deepEqual(requests, [])
	assert.ok(service.snapshot().every((task) => task.state === 'completed'))
})

void test('单项文件系统异常只记录该项失败，其他完整文件继续处理', async () => {
	const { deps, service, requests } = fixture({
		exists: async (path) => {
			if (path.endsWith('_101.m4a')) throw new Error('fixture fs failure')

			return true
		},
	})

	const outcome = await enqueuePlaylistDownloads(
		tracks,
		deps,
		new AbortController().signal,
		() => {},
	)

	assert.equal(outcome.added, 0)
	assert.equal(outcome.skipped, 1)
	assert.deepEqual(outcome.failures, ['视频：fixture fs failure'])
	assert.deepEqual(requests, [])
	assert.ok(service.snapshot().every((task) => task.state === 'completed'))
})

void test('停止准备保留之前已接受的下载，当前延迟文件检查不启动新任务', async () => {
	const { service, deps, requests } = fixture()
	const controller = new AbortController()
	const enqueue = deps.enqueue
	deps.enqueue = async (...args) => {
		const accepted = await enqueue(...args)

		if (accepted) controller.abort()

		return accepted
	}

	const outcome = await enqueuePlaylistDownloads(
		tracks,
		deps,
		controller.signal,
		() => {},
	)

	await settle(service)
	assert.deepEqual(outcome, {
		added: 1,
		skipped: 0,
		failures: [],
		cancelled: true,
	})
	assert.deepEqual(requests, [101])
})

void test('预先取消的下载请求返回未接受，不查询文件也不改变队列', async () => {
	const { service } = fixture({
		exists: () => {
			throw new Error('不应检查文件')
		},
	})

	const controller = new AbortController()
	controller.abort()
	assert.equal(
		await service.downloadTrack(video, parts[0], controller.signal),
		false,
	)
	assert.ok(service.snapshot().every((task) => task.state === 'completed'))
})
