import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createDownloadService } from '../src/downloads/service.ts'

const video = { bvid: 'BVRecovery', title: '原记录', author: '作者' }
const part = { cid: 101, page: 1, part: '第一集' }
const file = '/app/BVRecovery_101.m4a'
const temporary = '/app/BVRecovery_101.part'

function fixture({ present = false, exists } = {}) {
	const files = new Map(present ? [[file, 'old']] : [])
	const calls = { resolve: 0, download: 0 }

	const service = createDownloadService({
		read: () => [
			{
				id: 'BVRecovery_101',
				video,
				part,
				state: 'completed',
				bytes: 3,
				total: 3,
				createdAt: 1,
			},
		],
		write() {},
		directory: '/app',
		mkdir: async () => {},
		exists: exists ?? (async (path) => files.has(path)),
		unlink: async (path) => {
			files.delete(path)
		},
		move: async (from, to) => {
			assert.ok(files.has(from))
			files.set(to, files.get(from))
			files.delete(from)
		},
		resolve: async () => {
			calls.resolve++

			return ['https://fixture/audio']
		},
		download: (_url, path, progress) => {
			calls.download++
			files.set(path, 'replacement')
			progress(11, 11)

			return {
				promise: Promise.resolve({ statusCode: 200, bytesWritten: 11 }),
				stop() {},
			}
		},
	})

	return { service, files, calls }
}

function completed(service) {
	if (service.snapshot()[0]?.state === 'completed') return Promise.resolve()

	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			unsubscribe()
			reject(new Error('下载未完成'))
		}, 1000)

		const unsubscribe = service.subscribe(() => {
			if (service.snapshot()[0]?.state === 'completed') {
				clearTimeout(timer)
				unsubscribe()
				resolve()
			}
		})
	})
}

void test('与原版 iOS 一致：完成文件存在时复用，不再次解析或改写', async () => {
	const { service, files, calls } = fixture({ present: true })
	const before = service.snapshot()[0]
	await service.downloadTrack(video, part)
	assert.equal(service.snapshot()[0], before)
	assert.deepEqual(calls, { resolve: 0, download: 0 })
	assert.equal(files.get(file), 'old')
})

void test('完成记录对应的文件丢失时重新排队、解析新地址并发布文件', async () => {
	const { service, files, calls } = fixture()
	const states = []

	const unsubscribe = service.subscribe(() =>
		states.push(service.snapshot()[0].state),
	)

	await service.downloadTrack({ ...video, title: '更新后的信息' }, part)
	await completed(service)
	unsubscribe()
	assert.deepEqual(calls, { resolve: 1, download: 1 })
	assert.ok(states.includes('queued'))
	assert.ok(states.includes('downloading'))
	assert.equal(states.at(-1), 'completed')
	assert.equal(files.get(file), 'replacement')
	assert.equal(files.has(temporary), false)
	assert.equal(service.snapshot()[0].bytes, 11)
	assert.equal(service.snapshot()[0].video.title, '更新后的信息')
	assert.equal(service.snapshot()[0].createdAt, 1)
})

void test('两个并发文件检查不能为同一分 P 重复启动下载', async () => {
	let release

	const gate = new Promise((resolve) => {
		release = resolve
	})

	const { service, calls } = fixture({
		exists: (path) => (path === file ? gate : Promise.resolve(false)),
	})

	const first = service.downloadTrack(video, part)
	const second = service.downloadTrack(video, part)
	release(false)
	await Promise.all([first, second])
	await completed(service)
	assert.deepEqual(calls, { resolve: 1, download: 1 })
})

void test('文件检查期间用户移除任务，延迟检查不能复活已删除记录', async () => {
	let release
	let checks = 0

	const gate = new Promise((resolve) => {
		release = resolve
	})

	const { service, calls } = fixture({
		exists: (path) =>
			path === file && ++checks === 1 ? gate : Promise.resolve(false),
	})

	const request = service.downloadTrack(video, part)
	await service.remove('BVRecovery_101')
	release(false)
	await request
	assert.equal(service.snapshot().length, 0)
	assert.deepEqual(calls, { resolve: 0, download: 0 })
})

void test('文件检查错误保留完成记录；请求校验向调用者报告且普通入队保持同步校验', async () => {
	const { service, calls } = fixture({
		exists: async () => {
			throw new Error('fixture fs error')
		},
	})

	const before = service.snapshot()[0]
	await assert.rejects(service.downloadTrack(video, part), /fixture fs error/)
	assert.equal(service.snapshot()[0], before)
	assert.deepEqual(calls, { resolve: 0, download: 0 })
	await assert.rejects(
		service.downloadTrack({ ...video, bvid: '../invalid' }, part),
		/编号无效/,
	)
	assert.throws(
		() => service.enqueue({ ...video, bvid: '../invalid' }, part),
		/编号无效/,
	)
})
