import { Platform } from 'react-native'
import type { Haptics } from 'react-native-nitro-haptics/src/specs/Haptics.nitro'
import { NitroModules } from 'react-native-nitro-modules'

/** 对应源码 Context_Click 在 iOS 的 selection 映射；宿主使用已有 Nitro Haptics。 */
export function contextClick() {
	try {
		// 延迟解析原生对象，能力缺失不能使整个联邦入口初始化失败。
		const haptics = NitroModules.createHybridObject<Haptics>('Haptics')

		if (Platform.OS === 'ios') haptics.selection()
		else haptics.performAndroidHaptics('context-click')

		return true
	} catch {
		// 与源码一致，触感不可用不阻止播放和导航。
		return false
	}
}
