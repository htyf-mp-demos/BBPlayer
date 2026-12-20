import assert from 'node:assert/strict'
import { test } from 'node:test'

import { lyricTime, lyricSeek } from '../src/lyrics/offset.ts'
import { activeLyricIndex } from '../src/lyrics/timeline.ts'

test('歌词当前行随偏移、跳转及首尾边界变化', () => {
	const lines = [{ startTime: 1000 }, { startTime: 3000 }, { startTime: 6000 }]
	assert.equal(activeLyricIndex(lines, 999), 0)
	assert.equal(activeLyricIndex(lines, 1000), 0)
	assert.equal(activeLyricIndex(lines, lyricTime(4, 1) * 1000), 1)
	assert.equal(activeLyricIndex(lines, 6001), 2)
	assert.equal(activeLyricIndex([], 6001), -1)
	assert.equal(lyricSeek(lines[1].startTime, 1), 4)
})
