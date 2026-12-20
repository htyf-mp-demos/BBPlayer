import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

import { localTrackMenu } from '../src/features/playlist/local/trackMenu.ts'

// 直接运行只读原版 hook 的菜单生成部分；不执行路由、下载或网络操作。
const source = readFileSync(new URL('../../../../github/BBPlayer/apps/mobile/src/features/playlist/local/hooks/useLocalPlaylistMenu.ts', import.meta.url), 'utf8')
const body = source.slice(source.indexOf('const PLAY_NEXT_ICON')).replaceAll('export ', '').replace(/import\('([^']+)'\)/g, (_, path) => JSON.stringify(path))

const originalHook = runInNewContext(stripTypeScriptTypes(body, { mode: 'transform' }) + ';useLocalPlaylistMenu', {
	Icon: { select: options => options.ios },
	DownloadState: { COMPLETED: 'completed' },
	useRouter: () => ({ navigate() {} }),
	useCallback: callback => callback,
})

const noop = () => {}
const actions = { playNext: noop, addToPlaylist: noop, viewDetails: noop, viewUploader: noop, download: noop, copyCover: noop, editMetadata: noop, deleteTrack: noop }
const describe = items => Array.from(items, item => ({ title: item.title, testID: item.testID, isHighFreq: item.isHighFreq ?? false, danger: item.danger ?? false }))

void test('歌曲菜单与原版实际生成器一致，覆盖 144 组列表类型、权限、来源和下载状态', () => {
	for (const playlistType of ['local', 'favorite', 'collection', 'series', 'multi_page', 'dynamic']) {
		for (const isReadOnly of [false, true]) for (const isBilibili of [false, true]) {
			const original = originalHook({ playlist: { id: 1, type: playlistType }, isReadOnly, deleteTrack: noop, openAddToPlaylistModal: noop, openEditTrackModal: noop })

			for (const downloadState of [undefined, 'queued', 'downloading', 'completed', 'failed', 'stopped']) {
				const actual = localTrackMenu({ playlistType, isReadOnly, isBilibili, downloadState, actions })
				const expected = original({ source: isBilibili ? 'bilibili' : 'local' }, downloadState)
				assert.deepEqual(describe(actual), describe(expected), `${playlistType}/${isReadOnly}/${isBilibili}/${downloadState}`)
			}
		}
	}
})
