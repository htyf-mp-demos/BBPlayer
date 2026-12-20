import assert from 'node:assert/strict'
import { test } from 'node:test'

import { enqueuePlaylistDownloads } from '../src/downloads/batch.ts'

test('批量下载按指定分 P 或首分 P 入队，复用分集请求并去重', async () => {
	const tracks = [
		{ bvid: 'BV1', title: 'A', author: 'A' },
		{ bvid: 'BV1', cid: 2, title: 'B', author: 'A' },
		{ bvid: 'BV1', cid: 2, title: '重复', author: 'A' },
		{ bvid: 'BV2', cid: 8, title: '缺失', author: 'B' },
	]

	const calls = [],
		queued = []

	const result = await enqueuePlaylistDownloads(
		tracks,
		{
			getParts: async (bvid) => {
				calls.push(bvid)

				return bvid === 'BV1'
					? [
							{ cid: 1, page: 1, part: '一' },
							{ cid: 2, page: 2, part: '二' },
						]
					: []
			},
			enqueue: async (video, part) => {
				queued.push([video.bvid, part.cid])

				return true
			},
			getKnownPart: () => undefined,
		},
		new AbortController().signal,
		() => {},
	)

	assert.deepEqual(calls, ['BV1', 'BV2'])
	assert.deepEqual(queued, [
		['BV1', 1],
		['BV1', 2],
	])
	assert.equal(result.added, 2)
	assert.equal(result.skipped, 1)
	assert.equal(result.failures.length, 1)
})

test('批量准备可停止，已入队任务保留', async () => {
	const controller = new AbortController()
	const queued = []

	const result = await enqueuePlaylistDownloads(
		[
			{ bvid: 'BV1', title: '一', author: 'A' },
			{ bvid: 'BV2', title: '二', author: 'B' },
		],
		{
			getParts: async () => [{ cid: 1, page: 1, part: '一' }],
			enqueue: async (video) => {
				queued.push(video.bvid)
				controller.abort()

				return true
			},
			getKnownPart: () => undefined,
		},
		controller.signal,
		() => {},
	)

	assert.deepEqual(queued, ['BV1'])
	assert.equal(result.cancelled, true)
	assert.equal(result.added, 1)
})

void test('失效视频不会请求分 P 或加入下载队列', async () => {
	const result = await enqueuePlaylistDownloads(
		[
			{
				bvid: 'BV1',
				cid: 1,
				title: '失效视频',
				author: 'A',
				unavailable: true,
			},
		],
		{
			getParts: () => {
				throw new Error('不应请求')
			},
			enqueue: () => {
				throw new Error('不应入队')
			},
			getKnownPart: () => undefined,
		},
		new AbortController().signal,
		() => {},
	)

	assert.equal(result.added, 0)
	assert.deepEqual(result.failures, ['失效视频：视频已失效'])
})
