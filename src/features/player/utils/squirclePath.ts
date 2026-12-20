/**
 * react-native-fast-squircle 1.1.6 的 iOS SquirclePathGenerator.swift 等半径路径。
 * 保留三次曲线、圆弧与平滑预算；单位为逻辑点。MIT，许可见 ../vendor/SQUIRCLE-LICENSE。
 */
const radians = (degrees: number) => (degrees * Math.PI) / 180

export function squircleCorner(
	size: number,
	radius: number,
	smoothing: number,
) {
	const budget = size / 2
	const r = Math.min(radius, budget)

	if (r <= 0) return { a: 0, b: 0, c: 0, d: 0, p: 0, r: 0, arc: 0 }
	const p = Math.min((1 + smoothing) * r, budget)
	const s = Math.min(budget / r - 1, smoothing)
	const arcMeasure = 90 * (1 - s)
	const arc = Math.sin(radians(arcMeasure / 2)) * r * Math.SQRT2
	const distance = r * Math.tan(radians((90 - arcMeasure) / 4))
	const c = distance * Math.cos(radians(45 * s))
	const d = c * Math.tan(radians(45 * s))
	const b = (p - arc - c - d) / 3

	return { a: 2 * b, b, c, d, p, r, arc }
}

/** 原版矩形四角路径，等半径时预算由短边决定。 */
export function squircleRectPath(
	width: number,
	height: number,
	radius: number,
	smoothing: number,
): string {
	if (!(width > 0 && height > 0)) return ''

	const { a, b, c, d, p, r, arc } = squircleCorner(
		Math.min(width, height),
		radius,
		smoothing,
	)

	if (!r) return `M 0 0 H ${width} V ${height} H 0 Z`

	return `M ${width - p} 0
    c ${a} 0 ${a + b} 0 ${a + b + c} ${d}
    a ${r} ${r} 0 0 1 ${arc} ${arc}
    c ${d} ${c} ${d} ${b + c} ${d} ${a + b + c}
    L ${width} ${height - p}
    c 0 ${a} 0 ${a + b} ${-d} ${a + b + c}
    a ${r} ${r} 0 0 1 ${-arc} ${arc}
    c ${-c} ${d} ${-b - c} ${d} ${-a - b - c} ${d}
    L ${p} ${height}
    c ${-a} 0 ${-a - b} 0 ${-a - b - c} ${-d}
    a ${r} ${r} 0 0 1 ${-arc} ${-arc}
    c ${-d} ${-c} ${-d} ${-b - c} ${-d} ${-a - b - c}
    L 0 ${p}
    c 0 ${-a} 0 ${-a - b} ${d} ${-a - b - c}
    a ${r} ${r} 0 0 1 ${arc} ${-arc}
    c ${c} ${-d} ${b + c} ${-d} ${a + b + c} ${-d} Z`
}

/** 原版方形封面路径；沿用此前调用接口。 */
export function squirclePath(
	size: number,
	radius: number,
	smoothing: number,
): string {
	return squircleRectPath(size, size, radius, smoothing)
}
