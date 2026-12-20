import * as FS from '@dr.pogodin/react-native-fs'
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator'
import { Image } from 'react-native'

import { htyf } from '../../../../app.json'
import { mediaHeaders } from '../../../bilibili'
import imagePalette from '../vendor/image-palette.cjs'

import type { FluidPalette } from './fluidColors'

const cache = new Map<string, FluidPalette>()
let sequence = 0
const cacheRoot = `${FS.CachesDirectoryPath}/${htyf.appid}/palette`

const checkCanceled = (signal: AbortSignal) => {
	if (signal.aborted) throw new Error('提色已取消')
}

/**
 * 原版 1/5 尺寸、64 色量化、真实色块占比及 8 项 LRU；临时文件按小程序 ID 隔离并清理。
 * 用现有 ImageManipulator 缩图、纯 JS JPEG/MMCQ 提色替代未提供的 Swift 模块。
 * JPEG 转换和缩图插值仍可能与 UIKit 存在差异，不能据此宣称像素完全一致。
 */
export async function getPlayerPalette(
	uri: string,
	signal: AbortSignal,
): Promise<FluidPalette> {
	const cached = cache.get(uri)

	if (cached) {
		cache.delete(uri)
		cache.set(uri, cached)

		return cached
	}

	checkCanceled(signal)
	let source = uri
	let temporary: string | undefined
	let output: string | undefined

	try {
		if (/^https?:\/\//i.test(uri)) {
			const url = new URL(uri)

			const response = await fetch(uri, {
				signal,
				headers: /(^|\.)hdslb\.com$/i.test(url.hostname)
					? mediaHeaders
					: undefined,
				credentials: 'omit',
			})

			if (!response.ok) throw new Error('封面下载失败')
			const bytes = await response.arrayBuffer()
			checkCanceled(signal)

			if (bytes.byteLength > 5 * 1024 * 1024)
				throw new Error('封面文件超过 5 MB')
			await FS.mkdir(cacheRoot)
			temporary = `${cacheRoot}/${Date.now()}-${sequence++}.image`
			await FS.writeFile(temporary, bytes, 'ArrayBuffer')
			source = `file://${temporary}`
		}

		const { width, height } = await Image.getSize(source)
		checkCanceled(signal)

		const result = await manipulateAsync(
			source,
			[
				{
					resize: {
						width: Math.max(1, Math.floor(width / 5)),
						height: Math.max(1, Math.floor(height / 5)),
					},
				},
			],
			{ format: SaveFormat.JPEG, compress: 1 },
		)

		output = decodeURIComponent(result.uri.replace(/^file:\/\//, ''))
		checkCanceled(signal)
		const data = new Uint8Array(await FS.readFile(output, 'ArrayBuffer'))
		const palette = await imagePalette.paletteFromJpeg(data)
		checkCanceled(signal)
		cache.delete(uri)
		cache.set(uri, palette)
		const oldest = cache.keys().next()

		if (cache.size > 8 && !oldest.done) cache.delete(oldest.value)

		return palette
	} finally {
		if (temporary) await FS.unlink(temporary).catch(() => {})

		if (output) await FS.unlink(output).catch(() => {})
	}
}
