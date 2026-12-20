import { Platform } from 'react-native'
import type { Haptics } from 'react-native-nitro-haptics/src/specs/Haptics.nitro'
import { NitroModules } from 'react-native-nitro-modules'

/** 沿用原版 Long_Press／Confirm 在 iOS 的 heavy／success 映射。 */
export function queueHaptic(type: 'long-press' | 'confirm') {
	try {
		const native = NitroModules.createHybridObject<Haptics>('Haptics')

		if (Platform.OS === 'android') native.performAndroidHaptics(type)
		else if (type === 'confirm') native.notification('success')
		else native.impact('heavy')
	} catch {
		/* 与原版一致：触感不可用不阻止队列操作。 */
	}
}
