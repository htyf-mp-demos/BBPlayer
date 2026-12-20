import assert from 'node:assert/strict'
import { test } from 'node:test'

import { generateLoginCode, pollLoginCode, resolveB23 } from '../src/auth.ts'

void test('扫码生成使用宿主 fetch，不依赖共享 Headers 构造器，并传递取消和独立凭据策略', async (context) => {
	const signal = new AbortController().signal
	context.mock.method(globalThis, 'fetch', async (input, options) => {
		assert.equal(
			new URL(input).pathname,
			'/x/passport-login/web/qrcode/generate',
		)
		assert.equal(options.signal, signal)
		assert.equal(options.credentials, 'omit')
		assert.equal(options.headers.Cookie, undefined)

		return Response.json({
			code: 0,
			data: {
				url: 'https://www.bilibili.com/synthetic',
				qrcode_key: 'synthetic-key',
			},
		})
	})
	assert.deepEqual(await generateLoginCode(signal), {
		url: 'https://www.bilibili.com/synthetic',
		qrcode_key: 'synthetic-key',
	})
})

void test('轮询区分等待、确认、失效，只有成功且完整的非空凭据才能返回登录态', async (context) => {
	const signal = new AbortController().signal
	let status = 86101
	let cookie = ''
	context.mock.method(globalThis, 'fetch', async (input, options) => {
		assert.equal(
			new URL(input).searchParams.get('qrcode_key'),
			'key with & special',
		)
		assert.equal(options.credentials, 'omit')
		assert.equal(options.signal, signal)

		return Response.json(
			{ code: 0, data: { code: status } },
			{ headers: cookie ? { 'set-cookie': cookie } : {} },
		)
	})

	for (status of [86101, 86090, 86038])
		assert.deepEqual(await pollLoginCode('key with & special', signal), {
			status,
			cookie: '',
		})
	status = 0
	await assert.rejects(
		pollLoginCode('key with & special', signal),
		/未获取到 Cookie/,
	)
	cookie = 'SESSDATA=; Path=/, bili_jct=probe-csrf; Path=/'
	await assert.rejects(pollLoginCode('key with & special', signal), /不完整/)
	cookie =
		'SESSDATA=probe-session; Expires=Wed, 09 Jun 2038 10:18:14 GMT; Path=/, bili_jct=probe-csrf; Path=/, DedeUserID=4242; Path=/'
	assert.deepEqual(await pollLoginCode('key with & special', signal), {
		status: 0,
		cookie: 'SESSDATA=probe-session; bili_jct=probe-csrf; DedeUserID=4242',
	})
})

void test('HTTP、业务及结构异常不伪装成已生成或登录成功，取消原样向上传递', async (context) => {
	const signal = new AbortController().signal

	const mock = context.mock.method(
		globalThis,
		'fetch',
		async () => new Response('', { status: 503 }),
	)

	await assert.rejects(generateLoginCode(signal), /HTTP 503/)
	mock.mock.mockImplementation(async () =>
		Response.json({ code: -1, message: '服务端拒绝' }),
	)
	await assert.rejects(generateLoginCode(signal), /服务端拒绝/)
	await assert.rejects(pollLoginCode('k', signal), /服务端拒绝/)
	mock.mock.mockImplementation(async () => Response.json({ code: 0, data: {} }))
	await assert.rejects(generateLoginCode(signal), /获取二维码失败/)
	await assert.rejects(pollLoginCode('k', signal), /响应无效/)
	const aborted = new DOMException('cancelled', 'AbortError')
	mock.mock.mockImplementation(async () => {
		throw aborted
	})
	await assert.rejects(generateLoginCode(signal), (error) => error === aborted)
})

void test('短链接解析使用宿主 fetch 并保留 canonical 与重定向分支', async (context) => {
	const signal = new AbortController().signal

	const mock = context.mock.method(
		globalThis,
		'fetch',
		async (_url, options) => {
			assert.equal(options.credentials, 'omit')
			assert.equal(options.signal, signal)

			return new Response(
				'<link rel="canonical" href="https://www.bilibili.com/video/BVprobe">',
			)
		},
	)

	assert.equal(
		await resolveB23('https://b23.tv/probe', signal),
		'https://www.bilibili.com/video/BVprobe',
	)
	mock.mock.mockImplementation(async () => ({
		ok: true,
		text: async () => '',
		url: 'https://www.bilibili.com/video/BVredirect',
	}))
	assert.equal(
		await resolveB23('https://b23.tv/probe', signal),
		'https://www.bilibili.com/video/BVredirect',
	)
	mock.mock.mockImplementation(async () => ({
		ok: true,
		text: async () => '',
		url: 'https://b23.tv/probe',
	}))
	await assert.rejects(resolveB23('https://b23.tv/probe', signal), /未获取到/)
})
