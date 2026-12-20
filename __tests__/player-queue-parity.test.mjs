import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

import { playerQueueMenu } from '../src/features/player/components/queue/menu.ts'

const original = readFileSync(
	new URL(
		'../../../../github/BBPlayer/apps/mobile/src/components/modals/PlayerQueueModal.tsx',
		import.meta.url,
	),
	'utf8',
)

const target = readFileSync(
	new URL(
		'../src/features/player/components/queue/PlayerQueueSheetBody.tsx',
		import.meta.url,
	),
	'utf8',
)

const start = original.indexOf('const menuActions = useMenuActions(')
const menuBody = original.slice(start, original.indexOf('\n\treturn (', start))
const noop = () => {}

void test('队列菜单与原版实际声明的文案、顺序、禁用规则一致，覆盖 96 组输入', () => {
	for (const length of [0, 1, 2, 30, 60, 100, 200, 1000])
		for (const currentIndex of [-1, 0, 5]) {
			for (const shuffle of [false, true])
				for (const clearing of [false, true]) {
					const expected = runInNewContext(menuBody + ';menuActions', {
						queue: Array.from({ length }),
						currentIndex,
						shuffleMode: shuffle,
						clearing,
						useMenuActions: (entries) => entries,
						REVERSE_QUEUE_ICON: '',
						SAVE_QUEUE_ICON: '',
						CLEAR_QUEUE_ICON: '',
						reverseRemainingQueueHandler: noop,
						saveQueueToPlaylistHandler: noop,
						clearQueue: noop,
					})

					assert.deepEqual(
						playerQueueMenu(length, currentIndex, shuffle, clearing).map(
							({ title, disabled }) => ({ title, disabled }),
						),
						Array.from(expected, ({ title, attributes }) => ({
							title,
							disabled: attributes.disabled,
						})),
					)
				}
		}
})

function keysFrom(source, ids) {
	const a = source.indexOf('const rowKeys = useMemo(')
	const b = source.indexOf('const keyExtractor = useCallback(', a)
	const body = source.slice(a, b)

	return Array.from(
		runInNewContext(
			stripTypeScriptTypes(body, { mode: 'transform' }) + ';rowKeys',
			{
				queue: ids.map((id) => ({ id })),
				useMemo: (callback) => callback(),
			},
		),
	)
}

void test('LegendList 重复曲目的 key 与原版一致，重复副本不覆盖彼此', () => {
	for (const ids of [
		[],
		['a'],
		['a', 'b', 'a', 'a', 'b'],
		Array.from({ length: 100 }, (_, i) => `track-${i % 7}`),
	]) {
		const expected = keysFrom(original, ids)
		const actual = keysFrom(target, ids)
		assert.deepEqual(actual, expected)
		assert.equal(new Set(actual).size, ids.length)
	}
})
