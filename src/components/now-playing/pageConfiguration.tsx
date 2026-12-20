import { useFocusEffect } from '@react-navigation/native'
import {
	createContext,
	useCallback,
	useContext,
	useState,
	useMemo,
	type ReactNode,
} from 'react'

interface PageConfiguration {
	owner: symbol | null
	backgroundColor?: string
	bottomTabBarHeight: number
}

const initialConfiguration: PageConfiguration = {
	owner: null,
	bottomTabBarHeight: 0,
}

const Context = createContext<{
	configuration: PageConfiguration
	setConfiguration: React.Dispatch<React.SetStateAction<PageConfiguration>>
	space: number
} | null>(null)

/** 页面外观只在当前运行期间保存；Portal 弹窗不切路由，会自然保留底层配置。 */
export function NowPlayingBarProvider({
	visible,
	hasTrack,
	children,
}: {
	visible: boolean
	hasTrack: boolean
	children: ReactNode
}) {
	const [configuration, setConfiguration] = useState(initialConfiguration)

	const space = visible && hasTrack ? 70 : 0

	const value = useMemo(
		() => ({ configuration, setConfiguration, space }),
		[configuration, space],
	)

	return <Context value={value}>{children}</Context>
}

function useBarContext() {
	const context = useContext(Context)

	if (!context) throw new Error('NowPlayingBarProvider is required')

	return context
}

/** 对应原版 useNowPlayingBar；旧页面延迟失焦不能清掉新页面的颜色。 */
export function useNowPlayingBar(
	backgroundColor?: string,
	bottomTabBarHeight = 0,
) {
	const { setConfiguration } = useBarContext()

	useFocusEffect(
		useCallback(() => {
			const owner = Symbol('now-playing-bar-page')
			setConfiguration({ owner, backgroundColor, bottomTabBarHeight })

			return () =>
				setConfiguration((previous) =>
					previous.owner === owner ? initialConfiguration : previous,
				)
		}, [backgroundColor, bottomTabBarHeight, setConfiguration]),
	)
}

export function useNowPlayingBarConfiguration() {
	return useBarContext().configuration
}

export function useNowPlayingBarSpace() {
	return useBarContext().space
}
