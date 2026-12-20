import { LinearGradient } from 'expo-linear-gradient'
import { memo, useState } from 'react'
import { Image, StyleSheet, Text, useColorScheme, View } from 'react-native'
import { runes } from 'runes2'

import { getGradientColors } from '../../../../../../github/BBPlayer/apps/mobile/src/utils/color'

import { SquircleSurface } from './SquircleSurface'

/** 原版封面 URL 规则；此纯分支不加载同文件中的 Orpheus 原生缓存入口。 */
export function resolveArtworkUri(cover: string | undefined, maxSize = 400) {
	if (!cover) return undefined

	const secure = cover.startsWith('//')
		? `https:${cover}`
		: cover.replace(/^http:/, 'https:')

	return /^https?:\/\/i[0-2]\.hdslb\.com\/bfs\//.test(secure) &&
		!secure.includes('@')
		? `${secure}@${maxSize}w_${maxSize}h`
		: secure
}

function ArtworkImage({
	uri,
	size,
	onError,
}: {
	uri: string
	size: number
	onError: () => void
}) {
	return (
		<Image
			source={{ uri }}
			resizeMode='cover'
			style={{ width: size, height: size }}
			onError={onError}
		/>
	)
}

/** CoverWithPlaceHolder 的几何、原生渐变和首字；以宿主 RN Image 替换未提供的 Expo Image。 */
const SourceArtwork = memo(function SourceArtwork({
	id,
	title,
	cover,
	size,
}: {
	id: string | number
	title: string
	cover?: string
	size: number
}) {
	const dark = useColorScheme() === 'dark'
	const validTitle = title.trim()
	const { color1, color2 } = getGradientColors(validTitle || String(id), dark)
	const uri = resolveArtworkUri(cover)
	const [failed, setFailed] = useState<string>()
	const [previousCover, setPreviousCover] = useState(cover)

	if (cover !== previousCover) {
		setPreviousCover(cover)
		setFailed(undefined)
	}

	const placeholder = !uri || failed === uri

	return (
		<SquircleSurface
			radius={size * 0.22}
			style={{ width: size, height: size }}
		>
			<View style={{ width: size, height: size, backgroundColor: color1 }}>
				{placeholder ? (
					<LinearGradient
						colors={[color1, color2]}
						start={{ x: 0, y: 0 }}
						end={{ x: 1, y: 1 }}
						style={styles.gradient}
					>
						<Text style={[styles.letter, { fontSize: size * 0.45 }]}>
							{runes(validTitle)[0]?.toUpperCase()}
						</Text>
					</LinearGradient>
				) : (
					<ArtworkImage
						key={`${id}:${uri}`}
						uri={uri}
						size={size}
						onError={() => setFailed(uri)}
					/>
				)}
			</View>
		</SquircleSurface>
	)
})

export default SourceArtwork

const styles = StyleSheet.create({
	gradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
	letter: { fontWeight: 'bold', color: 'rgba(255, 255, 255, 0.7)' },
})
