import type { LegendListRef } from '@legendapp/list/react-native'
import { LegendList } from '@legendapp/list/react-native'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import Color from 'color'
import {
	createContext,
	memo,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from 'react'
import { View } from 'react-native'
import {
	GestureDetector,
	GestureHandlerRootView,
	Touchable,
	usePanGesture,
} from 'react-native-gesture-handler'
import { Menu, Portal, Text, useTheme } from 'react-native-paper'
import Animated, {
	useAnimatedStyle,
	useSharedValue,
} from 'react-native-reanimated'

import { useDeferredSheetAction } from '../../../../../../../../github/BBPlayer/apps/mobile/src/hooks/ui/useDeferredSheetAction'
import IconButton from '../../../../components/common/SourceIconButton'
import { contextClick } from '../../../../components/now-playing/contextClick'

import { queueHaptic } from './haptics'
import { playerQueueMenu } from './menu'
import type { PlayerQueueSheetProps, QueueSheetTrack } from './PlayerQueueSheet'

const QueueCurrentTrackContext = createContext<string | undefined>(undefined)
const ROW_HEIGHT = 64
const EDGE_ZONE = 64
const SCROLL_STEP = 8

const TrackItem = memo(
	({
		track,
		onSwitchTrack,
		onRemoveTrack,
		onDragStart,
		onDragUpdate,
		onDragEnd,
		isDragging,
		index,
	}: {
		track: QueueSheetTrack
		onSwitchTrack: (index: number) => void
		onRemoveTrack: (index: number) => void
		onDragStart: (index: number, translationY: number, touchY: number) => void
		onDragUpdate: (translationY: number) => void
		onDragEnd: () => void
		isDragging: boolean
		index: number
	}) => {
		const colors = useTheme().colors
		const isCurrentTrack = useContext(QueueCurrentTrackContext) === track.id

		const dragPan = usePanGesture({
			activateAfterLongPress: 300,
			runOnJS: true,
			onActivate: (event) => onDragStart(index, event.translationY, event.y),
			onUpdate: (event) => onDragUpdate(event.translationY),
			onFinalize: onDragEnd,
		})

		return (
			<GestureDetector gesture={dragPan}>
				<View
					collapsable={false}
					style={{
						backgroundColor: isCurrentTrack
							? colors.elevation.level5
							: undefined,
						overflow: 'hidden',
						height: ROW_HEIGHT,
						opacity: isDragging ? 0.35 : 1,
						flexDirection: 'row',
						alignItems: 'center',
					}}
				>
					<Touchable
						style={{ flex: 1 }}
						focusable
						accessibilityRole='button'
						accessibilityLabel={track.title}
						testID={`player-queue-track-${index}`}
						androidRipple={{}}
						onPress={() => onSwitchTrack(index)}
					>
						<View
							style={{
								flexDirection: 'row',
								alignItems: 'center',
								justifyContent: 'space-between',
								padding: 8,
								flex: 1,
							}}
						>
							<View
								style={{
									paddingRight: 0,
									flex: 1,
									marginLeft: 12,
									flexDirection: 'column',
								}}
							>
								<Text
									variant='bodyMedium'
									numberOfLines={1}
									style={{ fontWeight: 'bold' }}
								>
									{track.title}
								</Text>
								<Text
									variant='bodySmall'
									style={{ fontWeight: 'thin' }}
									numberOfLines={1}
								>
									{track.artist ?? '未知作者'}
								</Text>
							</View>
						</View>
					</Touchable>
					<IconButton
						testID={`player-queue-remove-track-${index}`}
						accessibilityLabel={`移除 ${track.title}`}
						icon='close-circle-outline'
						size={24}
						onPress={() => onRemoveTrack(index)}
					/>
				</View>
			</GestureDetector>
		)
	},
)

TrackItem.displayName = 'TrackItem'

/** 移植 PlayerQueueModal 的行、拖动算法与原生布局；仅以目标回调替换 Orpheus／查询。 */
function PlayerQueueSheetBody(props: PlayerQueueSheetProps) {
	const {
		visible,
		pureWhite: pureWhiteBackground,
		tracks: queue,
		currentId: currentTrackId,
		onDismiss,
		onSave,
		onClear,
	} = props

	const theme = useTheme()
	const sheetRef = useRef<TrueSheet>(null)
	const presented = useRef(false)
	const [menuVisible, setMenuVisible] = useState(false)
	const [sheetWidth, setSheetWidth] = useState(0)
	const handlersRef = useRef(props)
	const currentIdRef = useRef(currentTrackId)
	useLayoutEffect(() => {
		handlersRef.current = props
		currentIdRef.current = currentTrackId
	}, [props, currentTrackId])
	const { deferAction, runPendingAction } = useDeferredSheetAction()

	const dismissWithAction = useCallback(
		(action: () => void) => {
			deferAction(action)
			void sheetRef.current?.dismiss().catch(() => {})
		},
		[deferAction],
	)

	useEffect(() => {
		if (visible) void sheetRef.current?.present().catch(onDismiss)
		else if (presented.current) void sheetRef.current?.dismiss().catch(() => {})
	}, [visible, onDismiss])
	const didInitialScroll = useRef(false)
	const listReady = useRef(false)
	const flatListRef = useRef<LegendListRef>(null)
	const listHeightRef = useRef(0)
	const contentHeightRef = useRef(0)
	const scrollOffsetRef = useRef(0)
	const dragTranslationRef = useRef(0)
	const dragStartTranslationRef = useRef(0)
	const dragOriginRef = useRef(0)
	const dragTouchOffsetRef = useRef(ROW_HEIGHT / 2)
	const scrollDirectionRef = useRef(0)

	const dragRef = useRef<{ from: number; to: number; slot: number } | null>(
		null,
	)

	const [drag, setDrag] = useState<{
		from: number
		to: number
		slot: number
	} | null>(null)

	const ghostY = useSharedValue(0)
	const lineY = useSharedValue(0)

	const ghostStyle = useAnimatedStyle(() => ({
		transform: [{ translateY: ghostY.value }],
	}))

	const lineStyle = useAnimatedStyle(() => ({
		transform: [{ translateY: lineY.value }],
	}))

	const autoScrollRef = useRef<ReturnType<typeof setInterval> | null>(null)

	const stopAutoScroll = useCallback(() => {
		if (autoScrollRef.current !== null) clearInterval(autoScrollRef.current)
		autoScrollRef.current = null
		scrollDirectionRef.current = 0
	}, [])

	useEffect(() => stopAutoScroll, [stopAutoScroll])

	const queueRef = useRef(queue)
	useEffect(() => {
		queueRef.current = queue
	}, [queue])
	const shuffleMode = props.shuffle

	const currentIndex = useMemo(() => {
		if (!currentTrackId) return -1

		return queue.findIndex((t) => t.id === currentTrackId)
	}, [currentTrackId, queue])

	// LegendList 按 item 身份缓存行元素（见 Container 的 renderedItemInfo），
	// 切歌不会重建行，所以回调不能闭包 currentTrackId / queue，必须每次读取最新值。
	const switchTrackHandler = useCallback((index: number) => {
		if (index === -1) return
		const target = queueRef.current[index]

		if (!target) return

		if (target.id === currentIdRef.current) return
		handlersRef.current.onPlay(target.queueIndex)
	}, [])

	const removeTrackHandler = useCallback((index: number) => {
		const target = queueRef.current[index]

		if (target) handlersRef.current.onRemove(target.queueIndex)
	}, [])

	const updateDropTarget = useCallback(
		(translationY: number) => {
			const active = dragRef.current

			if (!active) return

			const ghostTop =
				dragOriginRef.current + translationY - dragStartTranslationRef.current

			ghostY.set(ghostTop)

			const slot = Math.max(
				0,
				Math.min(
					queueRef.current.length,
					Math.round(
						(ghostTop + dragTouchOffsetRef.current + scrollOffsetRef.current) /
							ROW_HEIGHT,
					),
				),
			)

			lineY.set(slot * ROW_HEIGHT - scrollOffsetRef.current - 1)
			const to = slot > active.from ? slot - 1 : slot

			if (slot !== active.slot) {
				dragRef.current = { ...active, to, slot }
				setDrag(dragRef.current)
			}
		},
		[ghostY, lineY],
	)

	const updateDrag = useCallback(
		(translationY: number) => {
			if (!dragRef.current) return
			dragTranslationRef.current = translationY
			updateDropTarget(translationY)

			const localY =
				dragOriginRef.current +
				translationY -
				dragStartTranslationRef.current +
				dragTouchOffsetRef.current

			const direction =
				localY < EDGE_ZONE
					? -1
					: localY > listHeightRef.current - EDGE_ZONE
						? 1
						: 0

			if (direction === scrollDirectionRef.current) return
			stopAutoScroll()

			if (direction !== 0) {
				scrollDirectionRef.current = direction
				autoScrollRef.current = setInterval(() => {
					const maxOffset = Math.max(
						0,
						contentHeightRef.current - listHeightRef.current,
					)

					const next = Math.max(
						0,
						Math.min(
							maxOffset,
							scrollOffsetRef.current + direction * SCROLL_STEP,
						),
					)

					if (next === scrollOffsetRef.current) return
					void flatListRef.current?.scrollToOffset({
						offset: next,
						animated: false,
					})
					scrollOffsetRef.current = next
					updateDropTarget(dragTranslationRef.current)
				}, 16)
			}
		},
		[stopAutoScroll, updateDropTarget],
	)

	const startDrag = useCallback(
		(index: number, translationY: number, touchY: number) => {
			if (dragRef.current || queueRef.current.length < 2) return
			const touchOffset = Math.max(0, Math.min(ROW_HEIGHT, touchY))
			const slot = index + (touchOffset >= ROW_HEIGHT / 2 ? 1 : 0)
			const next = { from: index, to: index, slot }
			dragRef.current = next
			setDrag(next)
			dragStartTranslationRef.current = translationY
			dragTranslationRef.current = translationY
			dragTouchOffsetRef.current = touchOffset
			dragOriginRef.current = index * ROW_HEIGHT - scrollOffsetRef.current
			ghostY.set(dragOriginRef.current)
			lineY.set(slot * ROW_HEIGHT - scrollOffsetRef.current - 1)
			queueHaptic('long-press')
		},
		[ghostY, lineY],
	)

	const endDrag = useCallback(() => {
		stopAutoScroll()
		const active = dragRef.current
		dragRef.current = null
		setDrag(null)

		if (active && active.from !== active.to)
			handlersRef.current.onMove(active.from, active.to)
	}, [stopAutoScroll])

	const reverseRemainingQueueHandler = useCallback(() => {
		queueHaptic('confirm')
		handlersRef.current.onReverse()
	}, [])

	// Tapping a single track queues another copy of it, and LegendList draws one row per key.
	const rowKeys = useMemo(() => {
		const copies = new Map<string, number>()

		return queue.map(({ id }) => {
			const copy = (copies.get(id) ?? 0) + 1
			copies.set(id, copy)

			return copy === 1 ? id : `${id}#${copy}`
		})
	}, [queue])

	const keyExtractor = useCallback(
		(item: QueueSheetTrack, index: number) => rowKeys[index] ?? item.id,
		[rowKeys],
	)

	const renderItem = useCallback(
		({ item, index }: { item: QueueSheetTrack; index: number }) => (
			<TrackItem
				track={item}
				onSwitchTrack={switchTrackHandler}
				onRemoveTrack={removeTrackHandler}
				index={index}
				onDragStart={startDrag}
				onDragUpdate={updateDrag}
				onDragEnd={endDrag}
				isDragging={drag?.from === index}
			/>
		),
		[
			switchTrackHandler,
			removeTrackHandler,
			startDrag,
			updateDrag,
			endDrag,
			drag,
		],
	)

	const scrollToCurrent = useCallback(() => {
		if (
			currentIndex === -1 ||
			!queue.length ||
			didInitialScroll.current ||
			!listReady.current ||
			!presented.current ||
			!listHeightRef.current
		)
			return
		void flatListRef.current?.scrollToIndex({
			animated: false,
			index: currentIndex,
			viewPosition: 0.5,
		})
		didInitialScroll.current = true
	}, [currentIndex, queue.length])

	const saveQueueToPlaylistHandler = useCallback(() => {
		if (!queue.length) return
		dismissWithAction(onSave)
	}, [queue.length, dismissWithAction, onSave])

	const menuActions = playerQueueMenu(queue.length, currentIndex, shuffleMode)

	const selectMenu = (id: string) => {
		setMenuVisible(false)

		if (id === 'reverse') reverseRemainingQueueHandler()
		else if (id === 'save') saveQueueToPlaylistHandler()
		else if (id === 'clear') dismissWithAction(onClear)
	}

	useEffect(() => {
		if (visible) scrollToCurrent()
	}, [visible, scrollToCurrent])

	return (
		<TrueSheet
			ref={sheetRef}
			detents={[0.75, 1]}
			cornerRadius={24}
			backgroundColor={theme.colors.elevation.level1}
			dimOpacity={pureWhiteBackground ? 0 : undefined}
			style={{ flex: 1 }}
			scrollableRef={flatListRef}
			onMount={scrollToCurrent}
			onDidPresent={() => {
				presented.current = true

				if (!visible) void sheetRef.current?.dismiss()
				scrollToCurrent()
			}}
			onDidDismiss={() => {
				stopAutoScroll()
				dragRef.current = null
				setDrag(null)
				presented.current = false
				setMenuVisible(false)
				onDismiss()
				didInitialScroll.current = false
				runPendingAction()
			}}
		>
			<QueueCurrentTrackContext.Provider value={currentTrackId}>
				<Portal.Host>
					<GestureHandlerRootView style={{ flex: 1 }}>
						<View
							style={{
								flex: 1,
							}}
						>
							<View
								onLayout={(event) =>
									setSheetWidth(event.nativeEvent.layout.width)
								}
								style={{
									flexDirection: 'row',
									justifyContent: 'space-between',
									alignItems: 'center',
									paddingHorizontal: 16,
									paddingTop: 16,
									borderBottomWidth: 1,
									borderBottomColor: theme.colors.elevation.level2,
								}}
							>
								<Text variant='titleMedium'>播放队列 ({queue.length})</Text>
								<View style={{ flexDirection: 'row', alignItems: 'center' }}>
									<IconButton
										icon='dots-vertical'
										testID='player-queue-menu'
										accessibilityLabel='播放队列菜单'
										onPress={() => {
											contextClick()
											setMenuVisible(true)
										}}
									/>
									<Menu
										visible={menuVisible}
										onDismiss={() => setMenuVisible(false)}
										anchor={{ x: Math.max(8, sheetWidth - 248), y: 64 }}
										contentStyle={{ width: 240 }}
									>
										{menuActions.map((action) => (
											<Menu.Item
												key={action.id}
												title={action.title}
												leadingIcon={action.icon}
												disabled={action.disabled}
												onPress={() => selectMenu(action.id)}
											/>
										))}
									</Menu>
								</View>
							</View>
							<View
								style={{ flex: 1, minHeight: 2, overflow: 'hidden' }}
								onLayout={(event) => {
									listHeightRef.current = event.nativeEvent.layout.height
									scrollToCurrent()
								}}
							>
								<LegendList
									ref={flatListRef}
									onReady={() => {
										listReady.current = true
										scrollToCurrent()
									}}
									data={queue}
									renderItem={renderItem}
									keyExtractor={keyExtractor}
									recycleItems
									// 行元素只在 item/extraData 变化时重建，isDragging 这类行内 props 得靠它刷新
									extraData={drag?.from ?? -1}
									showsVerticalScrollIndicator={false}
									nestedScrollEnabled
									scrollEnabled={drag === null}
									onScroll={(event) => {
										scrollOffsetRef.current = event.nativeEvent.contentOffset.y

										if (dragRef.current)
											updateDropTarget(dragTranslationRef.current)
									}}
									onContentSizeChange={(_width, height) => {
										contentHeightRef.current = height
										scrollToCurrent()
									}}
								/>
								{drag && (
									<Animated.View
										pointerEvents='none'
										style={[
											{
												position: 'absolute',
												left: 16,
												right: 16,
												top: 0,
												height: 3,
												borderRadius: 2,
												backgroundColor: theme.colors.primary,
												zIndex: 1,
											},
											lineStyle,
										]}
									/>
								)}
								{drag && queue[drag.from] && (
									<Animated.View
										pointerEvents='none'
										style={[
											{
												position: 'absolute',
												left: 0,
												right: 0,
												top: 0,
												height: ROW_HEIGHT,
												justifyContent: 'center',
												paddingHorizontal: 16,
												backgroundColor: Color(theme.colors.elevation.level5)
													.alpha(0.82)
													.rgb()
													.string(),
												elevation: 8,
												zIndex: 2,
											},
											ghostStyle,
										]}
									>
										<Text
											variant='bodyMedium'
											numberOfLines={1}
										>
											{queue[drag.from].title}
										</Text>
										<Text
											variant='bodySmall'
											numberOfLines={1}
										>
											{queue[drag.from].artist ?? '未知作者'}
										</Text>
									</Animated.View>
								)}
							</View>
							{props.error ? (
								<Text accessibilityRole='alert'>{props.error}</Text>
							) : null}
						</View>
					</GestureHandlerRootView>
				</Portal.Host>
			</QueueCurrentTrackContext.Provider>
		</TrueSheet>
	)
}

export default PlayerQueueSheetBody
