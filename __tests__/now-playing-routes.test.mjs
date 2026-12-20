import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

import {
	SOURCE_BAR_ROUTES,
	settledBarRoute,
	shouldHideGlobalBar,
} from '../src/components/now-playing/routePolicy.ts'

const original = readFileSync(
	new URL(
		'../../../../github/BBPlayer/apps/mobile/src/hooks/stores/nowPlayingBarStore.ts',
		import.meta.url,
	),
	'utf8',
)

const pureSource = original.slice(
	original.indexOf('export const HIDDEN_SEGMENT_ROOTS'),
	original.indexOf('export interface NowPlayingBarPageState'),
)

const originalPolicy = runInNewContext(
	stripTypeScriptTypes(pureSource.replaceAll('export ', ''), {
		mode: 'transform',
	}) + ';shouldHideNowPlayingBar',
)

void test('转场事件按当前页或已移除关闭页结算，旧打开事件不能提前恢复', () => {
	const playlist = { key: 'playlist-1', name: 'Playlist' }
	const player = { key: 'player-2', name: 'Player' }
	assert.equal(
		settledBarRoute({ index: 0, routes: [playlist] }, player.key, true),
		'Playlist',
	)
	assert.equal(
		settledBarRoute({ index: 0, routes: [playlist] }, player.key, false),
		undefined,
	)
	assert.equal(
		settledBarRoute(
			{ index: 1, routes: [playlist, player] },
			playlist.key,
			false,
		),
		undefined,
	)
	assert.equal(
		settledBarRoute(
			{ index: 1, routes: [playlist, player] },
			player.key,
			false,
		),
		'Player',
	)
	const settings = { key: 'settings-3', name: 'Settings' }

	const settled = settledBarRoute(
		{ index: 1, routes: [playlist, settings] },
		player.key,
		true,
	)

	assert.equal(shouldHideGlobalBar(settled), true)
})

void test('全部目标页面的播放条显示规则与映射到的原版路径一致', () => {
	for (const [target, source] of Object.entries(SOURCE_BAR_ROUTES)) {
		assert.equal(
			shouldHideGlobalBar(target),
			originalPolicy(source),
			`${target}: ${source}`,
		)
	}

	assert.equal(shouldHideGlobalBar('Playlist'), false)
	assert.equal(shouldHideGlobalBar('Downloads'), false)
	assert.equal(shouldHideGlobalBar('Comments'), true)
	assert.equal(shouldHideGlobalBar('Account'), true)
})

void test('导航增加页面时必须补齐播放条映射，未知页面暂不显示覆盖层', () => {
	const entry = readFileSync(
		new URL('../src/index.tsx', import.meta.url),
		'utf8',
	)

	const routes = entry.slice(
		entry.indexOf('type Routes = {'),
		entry.indexOf('\nsetApiCookie('),
	)

	const names = Array.from(
		routes.matchAll(/^  ([A-Z]\w*):/gm),
		(match) => match[1],
	)

	assert.deepEqual(
		Object.keys(SOURCE_BAR_ROUTES).sort((a, b) => a.localeCompare(b)),
		names.sort((a, b) => a.localeCompare(b)),
	)
	assert.equal(shouldHideGlobalBar('UnmappedFutureScreen'), true)
})
