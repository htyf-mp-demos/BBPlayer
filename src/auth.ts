import { parse, splitCookiesString } from 'set-cookie-parser'

const origin = 'https://passport.bilibili.com/x/passport-login/web/qrcode'

const headers = {
	'User-Agent':
		'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 BiliApp/6.66.0',
}

function jsonObject(value: unknown): value is object {
	// oxlint-disable-next-line anti-slop/no-runtime-typeof -- HTTP JSON 边界的容器校验，字段仍需后续逐项验证。
	return !!value && typeof value === 'object' && !Array.isArray(value)
}

function nonemptyString(value: unknown): value is string {
	// oxlint-disable-next-line anti-slop/no-runtime-typeof -- HTTP JSON 的字符串字段必须先在边界校验。
	return typeof value === 'string' && value.length > 0
}

function integerStatus(value: unknown): value is number {
	return Number.isInteger(value)
}

/** 生成 B 站扫码登录地址和一次性轮询密钥。 */
export async function generateLoginCode(signal: AbortSignal) {
	// 宿主共享 Nitro Fetch 的 Headers 构造器无法用于跨小程序 instanceof；使用宿主标准 fetch。
	const response = await fetch(`${origin}/generate`, {
		headers,
		signal,
		credentials: 'omit',
	})

	if (!response.ok) throw new Error(`获取二维码失败（HTTP ${response.status}）`)

	const result: unknown = await response.json()

	if (!jsonObject(result)) throw new Error('获取二维码失败')

	if (!('code' in result) || result.code !== 0)
		throw new Error(
			'message' in result && nonemptyString(result.message)
				? result.message
				: '获取二维码失败',
		)
	const data = 'data' in result ? result.data : undefined

	if (
		!jsonObject(data) ||
		!('url' in data) ||
		!('qrcode_key' in data) ||
		!nonemptyString(data.url) ||
		!nonemptyString(data.qrcode_key)
	)
		throw new Error('获取二维码失败')

	return { url: data.url, qrcode_key: data.qrcode_key }
}

/** 轮询扫码状态，仅在确认成功且收到有效凭据后返回 Cookie。 */
export async function pollLoginCode(key: string, signal: AbortSignal) {
	const response = await fetch(
		`${origin}/poll?qrcode_key=${encodeURIComponent(key)}`,
		{ headers, signal, credentials: 'omit' },
	)

	if (!response.ok)
		throw new Error(`查询登录状态失败（HTTP ${response.status}）`)

	const result: unknown = await response.json()

	if (!jsonObject(result)) throw new Error('登录状态响应无效')

	if (!('code' in result) || result.code !== 0)
		throw new Error(
			'message' in result && nonemptyString(result.message)
				? result.message
				: '查询登录状态失败',
		)
	const data = 'data' in result ? result.data : undefined

	if (!jsonObject(data) || !('code' in data) || !integerStatus(data.code))
		throw new Error('登录状态响应无效')

	if (data.code !== 0) return { status: data.code, cookie: '' }
	const header = response.headers.get('set-cookie')

	if (!header) throw new Error('登录成功但未获取到 Cookie')
	const entries = parse(splitCookiesString(header))

	if (
		!entries.some((entry) => entry.name === 'SESSDATA' && entry.value) ||
		!entries.some((entry) => entry.name === 'bili_jct' && entry.value)
	) {
		throw new Error('登录成功但 Cookie 不完整')
	}

	return {
		status: 0,
		cookie: entries.map((entry) => `${entry.name}=${entry.value}`).join('; '),
	}
}

/** 解析 B 站短链的最终地址或页面 canonical 地址。 */
export async function resolveB23(
	url: string,
	signal: AbortSignal,
): Promise<string> {
	const response = await fetch(url, { headers, signal, credentials: 'omit' })

	if (!response.ok) throw new Error(`解析短链接失败（HTTP ${response.status}）`)
	const html = await response.text()

	const canonical =
		/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i.exec(html)?.[1]

	if (canonical) return canonical

	if (response.url && !/(^|\.)b23\.tv$/i.test(new URL(response.url).hostname))
		return response.url
	throw new Error('未获取到短链接的解析结果')
}
