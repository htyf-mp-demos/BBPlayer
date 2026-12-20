import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { compileFunction } from 'node:vm'

import { activeLyricIndex } from '../src/lyrics/timeline.ts'

void test('非空歌词的当前行逐项对照原版 useLyricSync 的实际搜索函数', () => {
	const source = readFileSync(
		new URL(
			'../../../../github/BBPlayer/apps/mobile/src/features/player/hooks/useLyricSync.ts',
			import.meta.url,
		),
		'utf8',
	)

	const marker = '(timestamp: number) => {'
	const start = source.indexOf(marker)
	assert.ok(start >= 0)
	const end = source.indexOf('\n\t\t},', start)
	assert.ok(end > start)

	const original = compileFunction(source.slice(start + marker.length, end), [
		'lyrics',
		'timestamp',
	])

	const corpora = [
		[1000],
		[0, 1000, 1000, 1001, 1000000],
		Array.from({ length: 100 }, (_, row) => row * row * 137 + 345),
	]

	for (const times of corpora) {
		const lines = times.map((startTime) => ({ startTime }))

		for (const timeMs of [
			-1000,
			0,
			NaN,
			Infinity,
			...times.flatMap((t) => [t - 1, t, t + 0.25, t + 1]),
		]) {
			assert.equal(
				activeLyricIndex(lines, timeMs),
				original(lines, timeMs / 1000),
				`${timeMs} / ${times.length}`,
			)
		}
	}
})
