import { create } from 'qrcode/lib/core/qrcode'
import { useMemo } from 'react'
import Svg, { Path, Rect } from 'react-native-svg'

/** 与原版 react-native-qrcode-svg 的默认 M 级、零内置边距一致；外层页面保留 10 点白边。 */
export function QrCode({ value, size }: { value: string; size: number }) {
	const { modules } = useMemo(
		() => create(value, { errorCorrectionLevel: 'M' }),
		[value],
	)

	let path = ''

	for (let row = 0; row < modules.size; row++) {
		let column = 0

		while (column < modules.size) {
			if (!modules.get(row, column)) {
				column++
				continue
			}

			const start = column

			while (column < modules.size && modules.get(row, column)) column++
			path += `M${start} ${row + 0.5}h${column - start}`
		}
	}

	return (
		<Svg
			width={size}
			height={size}
			viewBox={`0 0 ${modules.size} ${modules.size}`}
		>
			<Rect
				width='100%'
				height='100%'
				fill='white'
			/>
			<Path
				d={path}
				stroke='black'
				strokeWidth={1}
				strokeLinecap='butt'
			/>
		</Svg>
	)
}
