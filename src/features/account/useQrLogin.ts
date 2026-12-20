import { useCallback, useEffect, useReducer, useState } from 'react'

import { generateLoginCode, pollLoginCode } from '../../auth'

import { initialQrState, qrLoginReducer } from './qr-login-state'

/** 原版两秒轮询与 800ms 成功提示，宿主退出/刷新取消旧请求，防止旧账号回写。 */
export function useQrLogin({
	enabled,
	readCookie,
	onAuthenticated,
	onFinish,
}: {
	enabled: boolean
	readCookie: () => string
	onAuthenticated: (cookie: string) => void
	onFinish: () => void
}) {
	const [state, dispatch] = useReducer(qrLoginReducer, initialQrState)
	const [attempt, setAttempt] = useState(0)
	const [notice, setNotice] = useState('')
	const refresh = useCallback(() => setAttempt((value) => value + 1), [])
	const dismissNotice = useCallback(() => setNotice(''), [])
	useEffect(() => {
		if (!enabled) return
		const controller = new AbortController()
		const originalCookie = readCookie()
		let timer: ReturnType<typeof setTimeout> | undefined
		dispatch({ type: 'RESET' })
		setNotice('')

		const schedule = (key: string) => {
			timer = setTimeout(() => {
				void poll(key)
			}, 2000)
		}

		const poll = async (key: string) => {
			try {
				const result = await pollLoginCode(key, controller.signal)

				if (controller.signal.aborted) return

				if (result.status === 0) {
					if (readCookie() !== originalCookie) {
						dispatch({
							type: 'GENERATE_FAILURE',
							payload: '账号已改变，请重新扫码',
						})

						return
					}

					try {
						onAuthenticated(result.cookie)
					} catch {
						dispatch({
							type: 'GENERATE_FAILURE',
							payload: '保存 Cookie 失败，请重试',
						})

						return
					}

					dispatch({ type: 'LOGIN_SUCCESS' })
					setNotice('登录成功')
					timer = setTimeout(() => {
						if (!controller.signal.aborted) onFinish()
					}, 800)
				} else {
					dispatch({ type: 'POLL_UPDATE', payload: { code: result.status } })

					if (result.status !== 86038) schedule(key)
				}
			} catch (error) {
				if (controller.signal.aborted) return
				// 原版查询失败后保留二维码和当前状态，继续轮询，而不是清空页面并永久停止。
				setNotice(
					error instanceof Error
						? `获取二维码登录状态失败：${error.message}`
						: '获取二维码登录状态失败',
				)
				schedule(key)
			}
		}

		void generateLoginCode(controller.signal)
			.then((code) => {
				if (controller.signal.aborted) return
				dispatch({ type: 'GENERATE_SUCCESS', payload: code })
				schedule(code.qrcode_key)
			})
			.catch((error: Error) => {
				if (controller.signal.aborted) return
				dispatch({ type: 'GENERATE_FAILURE', payload: error.message })
				setNotice('获取二维码失败')
			})

		return () => {
			controller.abort()

			if (timer) clearTimeout(timer)
		}
	}, [enabled, attempt, readCookie, onAuthenticated, onFinish])

	return { state, refresh, notice, dismissNotice }
}
