import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
	initialQrState,
	qrLoginReducer,
} from '../src/features/account/qr-login-state.ts'

void test('扫码状态沿用原版：等待、已扫码、失效清理与刷新', () => {
	const waiting = qrLoginReducer(initialQrState, {
		type: 'GENERATE_SUCCESS',
		payload: { url: 'https://example.test/qr', qrcode_key: 'k' },
	})

	assert.equal(waiting.status, 'polling')
	assert.equal(waiting.statusText, '等待扫码')

	const scanned = qrLoginReducer(waiting, {
		type: 'POLL_UPDATE',
		payload: { code: 86090 },
	})

	assert.equal(scanned.statusText, '已扫码，等待确认')
	assert.equal(scanned.qrcodeUrl, waiting.qrcodeUrl)

	const expired = qrLoginReducer(scanned, {
		type: 'POLL_UPDATE',
		payload: { code: 86038 },
	})

	assert.equal(expired.status, 'expired')
	assert.equal(expired.qrcodeUrl, '')
	assert.equal(expired.qrcodeKey, '')
	assert.deepEqual(qrLoginReducer(expired, { type: 'RESET' }), initialQrState)
})

void test('生成失败与成功提示独立，不把未知轮询状态变成登录成功', () => {
	const failed = qrLoginReducer(initialQrState, {
		type: 'GENERATE_FAILURE',
		payload: '离线',
	})

	assert.equal(failed.status, 'error')
	assert.equal(failed.statusText, '获取二维码失败: 离线')

	const waiting = qrLoginReducer(initialQrState, {
		type: 'GENERATE_SUCCESS',
		payload: { url: 'https://example.test/qr', qrcode_key: 'k' },
	})

	assert.equal(
		qrLoginReducer(waiting, { type: 'POLL_UPDATE', payload: { code: 12345 } }),
		waiting,
	)
	const success = qrLoginReducer(waiting, { type: 'LOGIN_SUCCESS' })
	assert.equal(success.status, 'success')
	assert.equal(success.statusText, '登录成功')
})
