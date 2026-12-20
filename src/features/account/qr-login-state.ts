/** 沿用原版 qrcode-login.tsx 的状态与转换；接口状态值来自 BilibiliQrCodeLoginStatus。 */
export type QrStatus =
	| 'generating'
	| 'polling'
	| 'expired'
	| 'success'
	| 'error'

export interface QrLoginState {
	status: QrStatus
	statusText: string
	qrcodeKey: string
	qrcodeUrl: string
}

export type QrLoginAction =
	| { type: 'RESET' }
	| { type: 'GENERATE_SUCCESS'; payload: { qrcode_key: string; url: string } }
	| { type: 'GENERATE_FAILURE'; payload: string }
	| { type: 'POLL_UPDATE'; payload: { code: number } }
	| { type: 'LOGIN_SUCCESS' }

export const initialQrState: QrLoginState = {
	status: 'generating',
	statusText: '正在生成二维码...',
	qrcodeKey: '',
	qrcodeUrl: '',
}

export function qrLoginReducer(
	state: QrLoginState,
	action: QrLoginAction,
): QrLoginState {
	switch (action.type) {
		case 'RESET':
			return initialQrState
		case 'GENERATE_SUCCESS':
			return {
				...state,
				status: 'polling',
				statusText: '等待扫码',
				qrcodeKey: action.payload.qrcode_key,
				qrcodeUrl: action.payload.url,
			}
		case 'GENERATE_FAILURE':
			return {
				...state,
				status: 'error',
				statusText: `获取二维码失败: ${action.payload}`,
			}
		case 'LOGIN_SUCCESS':
			return { ...state, status: 'success', statusText: '登录成功' }
		case 'POLL_UPDATE':
			switch (action.payload.code) {
				case 86101:
					return { ...state, statusText: '等待扫码' }
				case 86090:
					return { ...state, statusText: '已扫码，等待确认' }
				case 86038:
					return {
						...state,
						status: 'expired',
						statusText: '二维码已过期',
						qrcodeKey: '',
						qrcodeUrl: '',
					}
				default:
					return state
			}
	}
}
