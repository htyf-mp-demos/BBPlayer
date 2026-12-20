/** HTYF 平面栈与原版路径的对应；settings 的所有子页继承隐藏规则。 */
export const SOURCE_BAR_ROUTES = {
	Search: '(tabs)',
	Onboarding: 'onboarding',
	Player: 'player',
	Uploader: 'playlist/remote/uploader/[mid]',
	Comments: 'comments/[bvid]',
	CommentImages: 'comments/images',
	Account: 'settings/bilibili-account',
	PhoneLogin: 'settings/bilibili-account/phone-login',
	Favorites: 'playlist/remote/favorite',
	ToView: 'playlist/remote/toview',
	Following: 'following',
	Favorite: 'playlist/remote/favorite/[id]',
	FavoriteSearch: 'playlist/remote/search-result/fav/[query]',
	Collection: 'playlist/remote/collection/[id]',
	MultiPage: 'playlist/remote/multipage/[bvid]',
	ExternalImport: 'playlist/external-sync',
	History: 'history/[date]',
	Recent: 'playlist/recently',
	Library: '(tabs)/library',
	Downloads: 'download',
	StorageSettings: 'settings/storage',
	PrivateData: 'settings/app-data',
	Backup: 'settings/backup',
	BBAccount: 'settings/account',
	SharedPlaylists: 'share/playlist',
	SharedPreview: 'share/playlist',
	Sharing: 'share/playlist',
	Settings: 'settings',
	PlaybackSettings: 'settings/playback',
	LyricsSettings: 'settings/lyrics',
	CdnSettings: 'settings/cdn',
	GeneralSettings: 'settings/general',
	AppearanceSettings: 'settings/appearance',
	ThemeSearch: 'settings/appearance/theme-search',
	AboutSettings: 'settings/about',
	OpenSourceLicenses: 'settings/about/licenses',
	DonationSettings: 'settings/donate',
	Playlist: 'playlist/local/[id]',
}

const routeMap = new Map(Object.entries(SOURCE_BAR_ROUTES))

/** JS Stack 返回时结束事件属于已被 pop 的页面；原版 Native Stack 的目标页事件不适用。 */
export function settledBarRoute(
	state: { index: number; routes: { key: string; name: string }[] },
	eventKey: string,
	closing: boolean,
) {
	const current = state.routes[state.index]

	const removedPageClosed =
		closing && !state.routes.some((route) => route.key === eventKey)

	return current && (current.key === eventKey || removedPageClosed)
		? current.name
		: undefined
}

const hiddenRoots = new Set([
	'player',
	'comments',
	'onboarding',
	'settings',
	'performance',
	'test',
])

export function shouldHideGlobalBar(routeName: string) {
	const source = routeMap.get(routeName)

	// 新增目标路由须先补齐对应关系，避免未知全屏页被播放条遮挡。
	return (
		!source ||
		hiddenRoots.has(source.split('/')[0]) ||
		source === 'playlist/external-sync'
	)
}
