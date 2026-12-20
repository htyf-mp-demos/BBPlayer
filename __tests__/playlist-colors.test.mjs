import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

import { clampHslLightness, hexToHsl, hslToString } from '../../../../github/BBPlayer/apps/mobile/src/utils/color.ts'
import { getPlaylistColors } from '../src/features/playlist/local/playlistColors.ts'

// 读取只读原版的实际函数和 useMemo 计算体，不维护另一份期望算法。
const source = readFileSync(new URL('../../../../github/BBPlayer/apps/mobile/src/hooks/ui/usePlaylistBackgroundColor.ts', import.meta.url), 'utf8')
const helpers = source.slice(source.indexOf('const DARK_BACKGROUND'), source.indexOf('export interface PlaylistBackgroundColorResult'))
const bodyStart = source.indexOf('\t\tif (pureWhiteBackground)', source.indexOf('const result = useMemo'))
const body = source.slice(bodyStart, source.indexOf('\n\t}, [palette,', bodyStart))
const code = stripTypeScriptTypes(`${helpers}\nfunction original(palette, isDarkMode, fallbackColor, pureWhiteBackground) {${body}}`, { mode: 'transform' })
const original = runInNewContext(`${code};original`, { clampHslLightness, hexToHsl, hslToString })

void test('歌单背景及按钮配色与原版实际计算体一致，覆盖昼夜、缺色、饱和度及优先级', () => {
	const palettes = [undefined, {}, ...['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#804080', '#123456'].flatMap(hex => [
		{ muted: { hex, population: 1 } },
		{ lightMuted: { hex, population: 1 }, darkMuted: { hex: '#445566', population: 2 }, muted: { hex: '#abcdef', population: 3 } },
	])]

	for (const palette of palettes) for (const dark of [false, true]) for (const white of [false, true]) {
		assert.deepEqual(getPlaylistColors(palette, dark, '#fef7ff', white), structuredClone(original(palette, dark, '#fef7ff', white)))
	}
})

void test('无封面使用主题背景；纯白模式不残留提色按钮色', () => {
	assert.deepEqual(getPlaylistColors(undefined, false, '#fef7ff', false), {
		backgroundColor: '#fef7ff', nowPlayingBarColor: undefined,
		primaryButtonColor: undefined, primaryButtonTextColor: undefined,
		secondaryButtonContainerColor: undefined, secondaryButtonIconColor: undefined,
	})
	assert.deepEqual(getPlaylistColors({ lightMuted: { hex: '#cc3388', population: 1 } }, false, '#fef7ff', true), { backgroundColor: '#FFFFFF', nowPlayingBarColor: '#FFFFFF' })
})
