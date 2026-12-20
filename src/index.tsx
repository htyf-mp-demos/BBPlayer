import { PlayerQueueSheet } from './features/player/components/queue/PlayerQueueSheet';
import { SaveQueueDialog } from './features/player/components/queue/SaveQueueDialog';
import { closePlayerQueue, openPlayerQueue, readPlayerQueueVisible, subscribePlayerQueue } from './features/player/components/queue/controller';
import type { SourceActionSheetHandle } from './components/common/SourceActionSheet';
import { TrackActionSheet } from './features/playlist/local/TrackActionSheet';
import { localTrackMenu } from './features/playlist/local/trackMenu';
import { BarReturnObserver } from './components/now-playing/BarReturnObserver';
import { SourceNowPlayingBar } from './components/now-playing/SourceNowPlayingBar';
import { NowPlayingBarProvider, useNowPlayingBar, useNowPlayingBarConfiguration, useNowPlayingBarSpace } from './components/now-playing/pageConfiguration';
import { shouldHideGlobalBar, settledBarRoute } from './components/now-playing/routePolicy';
import { useBarCover } from './components/now-playing/useBarCover';
import { SyncToBilibiliDialog } from './features/playlist/sync/SyncToBilibiliDialog';
import { useNetInfo } from '@react-native-community/netinfo';
import { isActuallyOffline } from './network';
import { ChapterList } from './features/player/components/ChapterList';
import ProgressRing from './features/playlist/remote/toview/components/ProgressRing';
import {
  createContext,
  useContext,
  useMemo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { rollbackCommentLike, updateCommentLike } from './features/comments/comment-like';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  useWindowDimensions,
  View,
  type ScrollViewProps,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import {
  GestureHandlerRootView,
  GestureDetector,
  usePinchGesture,
  usePanGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import {
  NavigationContainer,
  createNavigationContainerRef,
  NavigationIndependentTree,
  useFocusEffect,
} from '@react-navigation/native';
import {
  createStackNavigator,
  type StackScreenProps,
} from '@react-navigation/stack';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import Svg, { Rect, Path } from 'react-native-svg';
import type { LocalPlaylist } from './storage';
import {
  PaperProvider,
  Appbar,
  MD3LightTheme,
  Searchbar,
  Menu,
  Portal,
  Dialog,
  Modal as PaperModal,
  ProgressBar,
  Button as PaperButton,
  TextInput as PaperTextInput,
  IconButton as PaperIconButton,
  Text as PaperText,
  Snackbar,
  List,
  Divider,
  RadioButton,
  Checkbox,
  Icon as PaperIcon,
  useTheme as usePaperTheme,
} from 'react-native-paper';
import SettingsSectionTitle from './components/common/SettingsSectionTitle';
import ExpandableText from './components/common/ExpandableText';
import { findLinkedPlaylist } from './features/playlist/sync/linkedPlaylist';
import { playlistDuration } from './features/playlist/local/summary';
import { ResumeCard } from '../../../../github/BBPlayer/apps/mobile/src/features/playlist/resume/ResumeCard';
import { PlayerPager } from './features/player/components/PlayerPager';
import { PlayerReaderLayout } from './features/player/components/PlayerReaderLayout';
import { PlayerArtwork } from './features/player/components/PlayerArtwork';
import { PlaybackControls } from './features/player/components/PlaybackControls';
import OnboardingFlow, { type OnboardingDestination } from './features/onboarding/OnboardingFlow';
import SearchHistory from './features/search/SearchHistory';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import * as FS from '@dr.pogodin/react-native-fs';
import { launchImageLibrary } from 'react-native-image-picker';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import { snapshotPosition } from './track-resume';
import { restoreSharedMemberships } from './shared/restore';
import { canPersistPlaybackSnapshot } from './playback-restore';
import { exportFileName, exportPatternHasVariable } from './downloads/export';
import { CDN_OPTIONS, cdnProvider } from './cdn';
import { normalizeCookie } from './cookie';
import {
  parseExternalPlaylistInfo,
  fetchExternalPlaylist,
  bestExternalMatch,
  type ExternalSource,
  type ExternalPlaylist,
} from './external-playlist';
import {
  parseExternalSession,
  restoreExternalMatches,
  serializeExternalSession,
} from './external-session';
import { measureCdnSpeed } from './cdn-speed';
import { WeeklyHeatMap } from './features/heatmap/components/WeeklyHeatMap';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';
import { MULTIPAGE_VIDEO_KEYWORDS } from './features/playlist/remote/search-result/constants';
import { useLibraryGrid } from './features/library/shared/useLibraryGrid';
import {
  sortTracks,
  movePlaylistTrack,
  parsePlaylistSortId,
  getPlaylistSortId,
  getPlaylistSortLabel,
  PLAYLIST_SORT_OPTIONS,
  type PlaylistSort,
} from './features/playlist/local/sort';
import {
  useResponsiveLayout,
  isCompactSize,
  playerReaderLayout,
  ResponsiveLayoutContext,
  MAX_WIDTH,
  NAVIGATION_RAIL_WIDTH,
} from './hooks/ui/useResponsiveLayout';
import { resolveB23 } from './auth';
import { QrCodeLoginScreen } from './features/account/QrCodeLoginScreen';
import { useQrLogin } from './features/account/useQrLogin';
import {
  b23Url,
  videoIdFromText,
  avToBv,
  uploaderIdFromText,
  favoriteIdFromText,
  collectionFromText,
} from './search';
import Video, { type VideoRef } from 'react-native-video';
import { audioQualityLabel, visibleAudioQualities, qualityChangeAction, reportedAudioQualityLabel, resolveQualityAccount, type AudioCandidateQuality, type AudioQuality, type AudioQualityOption } from './audio-quality';
import { moveRelative } from './shared/pending-tracks';
import { sharedTrackKey } from './shared/pending-removal';
import { SongShareDialog } from './features/player/components/SongShareDialog';
import { LyricsShareDialog } from './features/player/components/LyricsShareDialog';
import { initializeLogs, logRuntime, readDebugLogging, setDebugLogging, shareTodayLog } from './logs/native';
import { syncTrackChange, type PendingTrackChange } from './shared/sync-track-change';
import { WebView } from 'react-native-webview';
import {
  phoneCaptcha,
  sendPhoneCode,
  loginPhoneCode,
  geetestHtml,
  allowCaptchaNavigation,
} from './phone-auth';
import jssdk from '@htyf-mp/js-sdk';

import {
  getAudioUrls,
  getProgressiveAudioUrls,
  bvToAv,
  reportPlaybackHistory,
  getAccount,
  getFavoriteFolders,
  searchFavoriteItems,
  getFollowedCollections,
  type FollowedCollection,
  getFavoritePage,
  getFavoriteQueue,
  getCollection,
  getCollectionQueue,
  getSeriesInfo,
  getSeriesPage,
  getToView,
  getFollowings,
  getFollowingGroups,
  getFollowingGroupMembers,
  type FollowingGroup,
  getUserRelation,
  setUserFollowing,
  type FollowingProfile,
  deleteToView,
  clearToView,
  createFavoriteFolder,
  removeFavoriteVideo,
  updateVideoFavoriteFolders,
  getVideoFavoriteFolders,
  type VideoFavoriteFolder,
  type FavoriteMedia,
  setApiCookie,
  getVideo,
  getParts,
  getRecognizedMusicName,
  getVideoPlayerInfo,
  getSubtitle,
  type BilibiliSubtitleTrack,
  getSearchSuggestions,
  searchUsers,
  getUploaderVideos,
  getUploaderInfo,
  getComments,
  getCommentReplies,
  likeComment,
  getVideoLike,
  setVideoLike,
  type Comment,
  type SearchUser,
  mediaHeaders,
  searchVideos,
  searchGarbSkins,
  getGarbSuitDetail,
  getGarbCollectionDetail,
  type Part,
  type VideoResult,
} from './bilibili';
import { titleWidth } from './capsule';
import { findResumePartIndex } from './features/playlist/resume/resumePart';
import {
  sharedPullCursor,
  applySharedChanges,
  commitSharedPull,
} from './shared/pull';
import {
  prepareFavoriteSync,
  remotePlaylistAuthor,
  replaceFavoriteTracks,
  commitRemoteTracks,
} from './features/playlist/sync/favorite';
import {
  resolvePlayerMode,
  type PlayerPreference,
} from './features/player/utils/playerPreference';
import {
  selectSubtitle,
  subtitleLabel,
  subtitleLinesForSelection,
} from './features/player/utils/subtitles';
import {
  normalizeChapters,
  chapterIndexAt,
  chapterBoundaries,
  type VideoViewPoint,
} from './features/player/utils/chapters';
import {
  recordFromSession,
  groupHistoryByDate,
  completedPlayCounts,
  dailyPlayCounts,
  historyDuration,
  historyTrackDuration,
  recentMostPlayed,
  type PendingPlaySession,
  findHistoryPart,
} from './history';
import { splitCommentMessage } from './comment-media';
import { metadataForPartSwitch } from './track-metadata';
import { ThumbUpBurst } from './theme/components/ThumbUpBurst';
import openSourceLibraries from './generated/licenses.json';
import { parseAndMergeLyrics } from '@bbplayer/splash';
import { EditLyricsDialog, type LyricsDraft } from './lyrics/EditLyricsDialog';
import { PlayerFunctionalSheet } from './features/player/components/menu/PlayerFunctionalSheet';
import { HighFreqButton } from './features/player/components/menu/HighFreqButton';
import SourceArtwork from './components/common/SourceArtwork';
import { PlaylistHeader } from './features/playlist/local/PlaylistHeader';
import { PlaylistDetailPage } from './features/playlist/local/PlaylistDetailPage';
import { useTitleDoubleTap } from './features/playlist/local/useTitleDoubleTap';
import { usePlaylistColors } from './features/playlist/local/usePlaylistColors';
import { PlaylistToolbar } from './features/playlist/local/PlaylistToolbar';
import { PlaylistTrackContent } from './features/playlist/local/PlaylistTrackContent';
import { PlaylistDownloadConfirmation } from './features/playlist/local/PlaylistDownloadConfirmation';
import { PlayerDownloadButton } from './features/player/components/menu/PlayerDownloadButton';
import { PlaybackSpeedDialog, SleepTimerDialog } from './features/player/components/modals/PlayerDialogs';
import { SourceAlert } from './components/common/SourceAlert';
import { lyricTime, lyricSeek } from './lyrics/offset';
import { LyricTimeline } from './lyrics/LyricTimeline';
import { LyricsOffsetControl } from './lyrics/LyricsOffsetControl';
import { LyricFallback } from './lyrics/LyricFallback';
import { formatDurationToHHMMSS } from './features/player/utils/sliderGeometry';
import SourceIconButton from './components/common/SourceIconButton';
import { PlayerHeader } from './features/player/components/PlayerHeader';
import { PlayerSlider } from './features/player/components/PlayerSlider';
import { PlayerBackground } from './features/player/components/PlayerBackground';
import { SubtitleToolbar, SubtitleTranscript } from './features/player/components/SubtitleTranscript';
import { exportSubtitles } from './features/player/utils/exportSubtitles';
import { playbackErrorMessage } from './features/player/utils/playbackError';
import { loudnessVolume } from './features/player/utils/loudness';
import { garbSearchKey } from './theme/search';
import { playbackFallbackKind, resolveProgressiveFallback } from './features/player/utils/progressiveFallback';
import { installSuit, readInstalledSuits, subscribeInstalledSuits, readActiveSuit, readActiveAvatarIndex, selectAvatarFrame, listSuitAvatarFrames, readActiveSliderIndex, selectSliderThumb, listSuitSliderThumbs, readActiveSkinIndex, selectSkin, listSuitSkins, readActiveBootCardIndex, selectBootCard, listSuitBootCards, readActiveDecorationIndex, selectDecoration, listSuitDecorations, readSuitThumbUpAnimation, readSuitHeader, readSuitTabIcons, readSuitSliderThumb, readSuitAvatarFrame, removeSuit, selectSuit, type SuitTabIcons, type SuitSliderThumb } from './theme/native';
import { resolveInitialPlayback } from './features/player/utils/initialPlayback';
import { isCurrentSource, normalizeMediaUri, shouldRefreshFailedSource } from './features/player/utils/sourceIdentity';
import { withPlaybackTimeout } from './features/player/utils/requestTimeout';
import { cleanLyricKeyword, type LyricCandidate } from './lyrics/qqmusic';
import {
  configureNeteaseCrypto,
  getBestLyrics,
  getCandidateLyrics,
  searchAllLyrics,
} from './lyrics/providers';
import { neteaseCrypto } from './lyrics/netease-native';
import {
  downloads,
  getDownloadUsage,
  getStaleExportUsage,
  clearStaleExports,
  getCachedCoverUri,
  subscribeCachedCovers,
  getCoverProgress,
  subscribeCoverProgress,
  retryMissingCovers,
  exportDownloadFiles,
} from './downloads/native';
import { enqueuePlaylistDownloads } from './downloads/batch';
import {
  applyLocalBackup,
  exportLocalBackup,
  pickLocalBackup,
  prepareBackupCovers,
  type PendingBackup,
} from './backup/native';
import { applyOriginalBackup } from './backup/original';
import { createCloudBackup, normalizeDirectory } from './backup/webdav';
import type { WebDavEntry } from './backup/webdav-client';
import { Buffer } from 'react-native-quick-crypto';
import Clipboard from '@react-native-clipboard/clipboard';
import { htyf as appConfig } from '../app.json';
declare const __APP_DEFINE_VERSION__: string | undefined;
import {
  authenticate as authenticateBBPlayer,
  getAccount as getBBPlayerAccount,
  updateProfile as updateBBPlayerProfile,
  getPreview as getSharedPreview,
  getChanges as getSharedChanges,
  getMyPlaylists,
  createSharedPlaylist,
  sharingUrl,
  getInvite,
  rotateInvite,
  getMembers,
  leaveShared,
  renameSharedPlaylist,
  removeSharedTracks,
  addSharedTracks,
  planSharedReorderRelative,
  reorderSharedTrack,
  shareLink,
  sharedVideos,
  subscribe as subscribeShared,
  type Preview,
  type ShareRole,
} from './shared/api';
import { errorCodes, isErrorWithCode } from '@react-native-documents/picker';
import {
  downloadQueue,
  findQueueTrack,
  type QueueTrack,
  offlinePlaylistQueue,
} from './downloads/queue';
import {
  appendQueueOrder,
  adjacentInOrder,
  shuffleOrder,
  insertNext,
  removeQueueEntry,
  moveQueuePosition,
  reverseRemainingQueue,
  queueDragTarget as calculateQueueDragTarget,
  queueScrollDirection,
  isSameQueueTrack,
  copyTrackForPlaylist,
  duplicateLocalPlaylist,
  newPlaylistTracks,
  partQueue,
  toViewQueue,
  type RepeatMode,
} from './queue';
import {
  readFavorites,
  resolveTrackMetadata,
  readTrackMetadata,
  saveTrackMetadata,
  toggleFavorite,
  readSearchHistory,
  saveSearchHistory,
  readRepeatMode,
  saveRepeatMode,
  readShuffle,
  saveShuffle,
  readBilibiliCookie,
  subscribeBilibiliCookie,
  readSendPlayHistory,
  readAudioQuality,
  readLoudnessEnabled,
  saveLoudnessEnabled,
  readTrackLoudness,
  saveTrackLoudness,
  subscribeLoudness,
  readSimultaneousPlayback,
  saveSimultaneousPlayback,
  subscribeSimultaneousPlayback,
  readSharedSyncFailures,
  recordSharedSyncFailure,
  retrySharedSyncFailures,
  subscribeSharedSyncFailures,
  sharedRetryKey,
  queueSharedTitle,
  readPendingSharedTitles,
  acknowledgeSharedTitle,
  discardSharedTitle,
  queueSharedRemoval,
  readPendingSharedRemovals,
  acknowledgeSharedRemoval,
  discardSharedRemovals,
  queueSharedAddition,
  readPendingSharedAdditions,
  acknowledgeSharedAddition,
  discardSharedAdditions,
  queueSharedReorder,
  readPendingSharedReorders,
  acknowledgeSharedReorder,
  discardSharedReorders,
  readTrackResume,
  saveTrackResume,
  clearTrackResume,
  readPlaybackSnapshot,
  savePlaybackSnapshot,
  clearPlaybackSnapshot,
  readDefaultPlayerMode,
  saveDefaultPlayerMode,
  readRestorePosition,
  saveRestorePosition,
  readAutoplayOnStart,
  saveAutoplayOnStart,
  readDownloadParallelism,
  saveDownloadParallelism,
  readCdnPreference,
  saveCdnPreference,
  readExpandMultiPageOnSync,
  saveExpandMultiPageOnSync,
  readStartupScreen,
  saveStartupScreen,
  readPlayerBackgroundStyle,
  savePlayerBackgroundStyle,
  subscribePlayerBackgroundStyle,
  readNowPlayingBarStyle,
  saveNowPlayingBarStyle,
  subscribeNowPlayingBarStyle,
  readPureWhiteBackground,
  savePureWhiteBackground,
  subscribePureWhiteBackground,
  saveAudioQuality,
  saveSendPlayHistory,
  writeBilibiliCookie,
  readPlayHistory,
  appendPlayHistory,
  readPendingPlaySession,
  writePendingPlaySession,
  clearPendingPlaySession,
  readLyrics,
  saveLyrics,
  storage,
  readBBPlayerSession,
  saveBBPlayerSession,
  readLyricSource,
  saveLyricSource,
  readVerbatimLyrics,
  saveVerbatimLyrics,
  readOldSchoolLyrics,
  saveOldSchoolLyrics,
  subscribeLyricAppearance,
  readPlaylists,
  subscribePlaylists,
  updatePlaylists,
} from './storage';

configureNeteaseCrypto(neteaseCrypto);
dayjs.extend(relativeTime);

type Routes = {
  Search: undefined;
  Onboarding: undefined;
  Player: {
    video: VideoResult;
    queue?: QueueTrack[];
    cid?: number;
    offline?: boolean;
    playerPreference?: PlayerPreference;
    openQueue?: boolean;
    preservePlayback?: boolean;
  };
  Uploader: { user: SearchUser };
  Comments: { bvid: string; root?: number };
  CommentImages: { urls: string[]; index: number };
  Account: { openQr?: boolean } | undefined;
  PhoneLogin: undefined;
  Favorites: undefined;
  ToView: undefined;
  Following: undefined;
  Favorite: { id: number; title: string };
  FavoriteSearch: { id: number; query: string; scope?: 'all' | 'this' };
  Collection: { id: number; type: 'collection' | 'series' };
  MultiPage: { video: VideoResult };
  ExternalImport: { id: string; source: ExternalSource };
  History: { date?: string; ranking?: boolean } | undefined;
  Recent: undefined;
  Library: undefined;
  Downloads: { notice?: string } | undefined;
  StorageSettings: undefined;
  PrivateData: undefined;
  Backup: undefined;
  BBAccount: undefined;
  SharedPlaylists: undefined;
  SharedPreview: { id: string; inviteCode?: string };
  Sharing: { playlistId: string };
  Settings: undefined;
  PlaybackSettings: undefined;
  LyricsSettings: undefined;
  CdnSettings: undefined;
  GeneralSettings: undefined;
  AppearanceSettings: undefined;
  ThemeSearch: undefined;
  AboutSettings: undefined;
  OpenSourceLicenses: undefined;
  DonationSettings: undefined;
  Playlist: { id: string };
};
setApiCookie(readBilibiliCookie());
const Stack = createStackNavigator<Routes>();

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
    >
      <Text style={styles.action}>{label}</Text>
    </Pressable>
  );
}

/** 只收窄与宿主胶囊相交的标题区域，输入框和列表保留页面全宽。 */
function Title({ children, textStyle }: { children: ReactNode; textStyle?: StyleProp<TextStyle> }) {
  const title = useRef<ComponentRef<typeof View>>(null);
  const pureWhite = usePureWhiteBackground();
  const activeSuit = useSyncExternalStore(subscribeInstalledSuits, readActiveSuit, readActiveSuit);
  const skinIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveSkinIndex, readActiveSkinIndex);
  const [skinHeader, setSkinHeader] = useState<{ image?: string; color?: string }>({});
  useEffect(() => {
    let active = true;
    setSkinHeader({});

    if (!activeSuit || pureWhite) return;
    void readSuitHeader(activeSuit, skinIndex).then(value => { if (active) setSkinHeader(value); });

    return () => { active = false; };
  }, [activeSuit, skinIndex, pureWhite]);
  const { width, height } = useWindowDimensions();
  const { top, left, right } = useSafeAreaInsets();
  const [available, setAvailable] = useState<number>();

  const latestCapsule = useRef<
    ReturnType<typeof jssdk.getMenuButtonBoundingClientRect> | undefined
  >(undefined);

  function measure(
    capsule = latestCapsule.current ?? jssdk.getMenuButtonBoundingClientRect(),
  ) {
    title.current?.measureInWindow((x, y, w, h) => {
      setAvailable(
        titleWidth({ left: x, top: y, right: x + w, bottom: y + h }, capsule),
      );
    });
  }

  useEffect(() => {
    let mounted = true;
    latestCapsule.current = undefined;
    measure();
    jssdk
      .getMenuButtonBoundingClientRectAsync?.()
      .then(rect => {
        if (mounted) {
          latestCapsule.current = rect;
          measure(rect);
        }
      })
      .catch(() => {
        // 同步读取已提供宿主不可用时的正常安全区布局。
      });
    return () => {
      mounted = false;
    };
  }, [width, height, top, left, right]);

  return (
    <View ref={title} collapsable={false} onLayout={() => measure()}>
      {skinHeader.image && !pureWhite ? <Image source={{ uri: skinHeader.image }} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} resizeMode="cover" /> : null}
      <Text numberOfLines={1} style={[styles.title, textStyle, { maxWidth: available }, !pureWhite && skinHeader.color ? { color: skinHeader.color } : null]}>
        {children}
      </Text>
    </View>
  );
}

function Page({
  children,
  maxWidth,
  scrollRef,
  onScroll,
  onLayout,
  onContentSizeChange,
  refreshControl,
  transparent = false,
  sidebar,
  fill = false,
}: {
  children: ReactNode;
  maxWidth?: number;
  scrollRef?: React.Ref<ComponentRef<typeof ScrollView>>;
  onScroll?: ScrollViewProps['onScroll'];
  onLayout?: ScrollViewProps['onLayout'];
  onContentSizeChange?: ScrollViewProps['onContentSizeChange'];
  refreshControl?: ScrollViewProps['refreshControl'];
  transparent?: boolean;
  sidebar?: ReactNode;
  fill?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const nowPlayingSpace = useNowPlayingBarSpace();
  const pureWhite = usePureWhiteBackground();
  const colors = usePaperTheme().colors;
  const { width, isTwoPane } = useResponsiveLayout();
  const split = !!sidebar && isTwoPane;
  const body = (
    <ScrollView
      ref={scrollRef}
      onScroll={onScroll}
      onLayout={onLayout}
      onContentSizeChange={onContentSizeChange}
      refreshControl={refreshControl}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={[
        styles.page,
        pureWhite && { backgroundColor: '#fff' },
        transparent && { backgroundColor: 'transparent' },
      ]}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 24 + nowPlayingSpace,
        paddingLeft: (split ? 0 : insets.left) + 16,
        paddingRight: insets.right + 16,
        width: '100%',
        maxWidth: split ? undefined : maxWidth,
        alignSelf: 'center',
        flexGrow: fill ? 1 : undefined,
      }}
    >
      {!split ? sidebar : null}
      {children}
    </ScrollView>
  );

  if (!split) return body;

  const paneWidth = Math.min(400, Math.max(300, width * 0.3));

  return <View style={{ flex: 1, flexDirection: 'row' }}>
    <ScrollView style={[styles.page, { width: paneWidth, flex: 0, flexGrow: 0 }, pureWhite && { backgroundColor: '#fff' }, transparent && { backgroundColor: 'transparent' }]} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 + nowPlayingSpace, paddingLeft: insets.left + 16, paddingRight: 16 }}>
      {sidebar}
    </ScrollView>
    <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant }} />
    <View style={{ flex: 1, minWidth: 0 }}>{body}</View>
  </View>;
}

function isRemotePlaylist(list: LocalPlaylist) {
  return !!list.remoteSource || /^bilibili:(favorite|collection|series|multi_page):[1-9]\d*$/.test(list.id);
}

/** 作者信息是可选补充；请求失败不应阻止已有歌单同步。 */
async function fetchRemotePlaylistAuthor(type: NonNullable<LocalPlaylist['remoteSource']>['type'], id: number, signal: AbortSignal) {
  try {
    if (type === 'favorite') {
      const info = (await getFavoritePage(id, 1, signal)).info;
      return remotePlaylistAuthor(info?.upper?.name, info?.upper?.mid);
    }
    if (type === 'collection') {
      const info = (await getCollection(id, signal)).info;
      return remotePlaylistAuthor(info?.upper?.name, info?.upper?.mid);
    }
    if (type === 'series') {
      const info = await getSeriesInfo(id, signal);
      const author = await getUploaderInfo(info.mid, signal);
      return remotePlaylistAuthor(author.name, info.mid);
    }
    const video = await getVideo(avToBv(BigInt(id)), signal);
    return remotePlaylistAuthor(video.author, video.mid);
  } catch {
    return undefined;
  }
}

function PlaylistPicker({
  visible,
  videos,
  onClose,
  excludePlaylistId,
  batch = false,
}: {
  visible: boolean;
  videos: VideoResult[];
  onClose: (completed: boolean) => void;
  excludePlaylistId?: string;
  batch?: boolean;
}) {
  const [lists, setLists] = useState(readPlaylists);
  const [addingError, setAddingError] = useState('');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [checkedPlaylists, setCheckedPlaylists] = useState<Set<string>>(() => new Set());
  const initialCheckedPlaylists = useRef(new Set<string>());
  const touchedPlaylists = useRef(new Map<string, LocalPlaylist>());
  const [creating, setCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const didAdd = useRef(false);
  useEffect(() => {
    if (visible) {
      setLists(readPlaylists());
      setAddingError('');
      setCreating(false);
      setNewPlaylistName('');
      didAdd.current = false;
      setSelectedPlaylistId(null);
      const first = videos[0];
      const checked = new Set(first ? readPlaylists().filter(list => list.tracks.some(track => track.bvid === first.bvid && track.cid === first.cid)).map(list => list.id) : []);
      initialCheckedPlaylists.current = checked;
      touchedPlaylists.current.clear();
      setCheckedPlaylists(new Set(checked));
    }
  }, [visible]);
  useEffect(() => {
    if (!visible) return;
    const listener = storage.addOnValueChangedListener(key => {
      if (key === 'bbplayer.session') setLists(readPlaylists());
    });
    const unsubscribe = subscribePlaylists(() => setLists(readPlaylists()));
    return () => { listener.remove(); unsubscribe(); };
  }, [visible]);
  const accountId = readBBPlayerSession()?.account.id;
  const available = lists.filter(
    list =>
      list.id !== excludePlaylistId &&
      !list.sourceIds &&
      !isRemotePlaylist(list) &&
      (!list.shareId ||
        (!!accountId &&
          list.shareAccountId === accountId &&
          (list.shareRole === 'owner' || list.shareRole === 'editor'))),
  );
  function addToPlaylist(list: LocalPlaylist) {
    if (!videos.length) return false;
    if (list.shareId) {
      const session = readBBPlayerSession();
      const latest = readPlaylists().find(entry => entry.id === list.id);
      if (
        !session ||
        !latest || latest.shareId !== list.shareId || latest.sourceIds || isRemotePlaylist(latest) ||
        latest.shareAccountId !== session.account.id ||
        (latest.shareRole !== 'owner' && latest.shareRole !== 'editor')
      ) {
        setLists(readPlaylists());
        setAddingError('歌单权限或状态已改变，请重新选择');
        return false;
      }
      try {
        const unique = newPlaylistTracks(latest.tracks, videos);
        if (unique.length) {
          queueSharedAddition(session.account.id, latest.shareId, unique);
          didAdd.current = true;
        }
        setLists(readPlaylists());
        setAddingError('');
      } catch (cause) {
        setAddingError(cause instanceof Error ? cause.message : '保存添加操作失败');
        return false;
      }
      return true;
    }
    const latest = readPlaylists().find(
      entry => entry.id === list.id,
    );
    if (!latest || latest.shareId || latest.sourceIds || isRemotePlaylist(latest)) {
      setLists(readPlaylists());
      setAddingError('歌单状态已改变，请重新选择');
      return false;
    }
    let addedAny = false;
    try {
      setLists(updatePlaylists(previous =>
        previous.map(entry => {
          if (
            entry.id !== list.id ||
            entry.shareId ||
            entry.sourceIds ||
            isRemotePlaylist(entry)
          )
            return entry;
          const unique = newPlaylistTracks(entry.tracks, videos);
          addedAny = unique.length > 0;
          return {
            ...entry,
            tracks: [...entry.tracks, ...unique],
          };
        }),
      ));
      if (addedAny) didAdd.current = true;
      setAddingError('');
    } catch (cause) {
      setAddingError(cause instanceof Error ? cause.message : '保存添加操作失败');
      return false;
    }
    return true;
  }
  function saveSingleSelection() {
    const video = videos[0];
    if (!video) return false;
    const latest = readPlaylists();
    const changed = [...touchedPlaylists.current.values()].filter(list => checkedPlaylists.has(list.id) !== initialCheckedPlaylists.current.has(list.id));
    const session = readBBPlayerSession();
    for (const list of changed) {
      const current = latest.find(entry => entry.id === list.id);
      if (!current || current.sourceIds || isRemotePlaylist(current) || current.shareId !== list.shareId ||
          (current.shareId && (!session || current.shareAccountId !== session.account.id ||
            (current.shareRole !== 'owner' && current.shareRole !== 'editor')))) {
        setAddingError('歌单权限或状态已改变，请重新选择');
        setLists(latest);
        return false;
      }
    }
    try {
      const needed = changed.filter(list => {
        const current = latest.find(entry => entry.id === list.id)!;
        return current.tracks.some(track => track.bvid === video.bvid && track.cid === video.cid) !== checkedPlaylists.has(list.id);
      });
      for (const list of needed) {
        const current = latest.find(entry => entry.id === list.id)!;
        if (current.shareId && session) {
          if (checkedPlaylists.has(list.id)) queueSharedAddition(session.account.id, current.shareId, [copyTrackForPlaylist(video)]);
          else {
            const existing = current.tracks.find(track => track.bvid === video.bvid && track.cid === video.cid);
            if (existing) queueSharedRemoval(session.account.id, current.shareId, [existing]);
          }
          if (checkedPlaylists.has(list.id)) initialCheckedPlaylists.current.add(list.id);
          else initialCheckedPlaylists.current.delete(list.id);
          didAdd.current = true;
        }
      }
      const localChanges = new Set(needed.filter(list => !list.shareId).map(list => list.id));
      if (localChanges.size) updatePlaylists(previous => previous.map(list => {
        if (!localChanges.has(list.id) || list.shareId || list.sourceIds || isRemotePlaylist(list)) return list;
        const tracks = list.tracks.filter(track => track.bvid !== video.bvid || track.cid !== video.cid);
        return { ...list, tracks: checkedPlaylists.has(list.id) ? [...tracks, copyTrackForPlaylist(video)] : tracks };
      }));
      didAdd.current = didAdd.current || needed.length > 0;
      return true;
    } catch (cause) {
      setLists(readPlaylists());
      setAddingError(`${didAdd.current ? '部分歌单已保存；' : ''}${cause instanceof Error ? cause.message : '保存歌单失败'}`);
      return false;
    }
  }
  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={() => onClose(didAdd.current)}
      >
        <Dialog.Title>添加到歌单</Dialog.Title>
        <Dialog.Content>
          {creating ? <PaperTextInput accessibilityLabel="新歌单名称" label="歌单名称" value={newPlaylistName} onChangeText={setNewPlaylistName} mode="outlined" /> : null}
          <ScrollView style={styles.dialogList}>
            {available.map(list => {
              return (
                <Pressable
                  key={list.id}
                  accessibilityRole={batch ? 'radio' : 'checkbox'}
                  accessibilityState={{ checked: batch ? selectedPlaylistId === list.id : checkedPlaylists.has(list.id) }}
                  style={styles.dialogOption}
                  onPress={() => { if (batch) setSelectedPlaylistId(list.id); else { touchedPlaylists.current.set(list.id, list); setCheckedPlaylists(previous => { const next = new Set(previous); if (next.has(list.id)) next.delete(list.id); else next.add(list.id); return next; }); } }}
                >
                  <Text style={styles.label}>
                    {batch ? (selectedPlaylistId === list.id ? '◉ ' : '○ ') : (checkedPlaylists.has(list.id) ? '☑ ' : '□ ')}{list.title}
                  </Text>
                  <Text style={styles.body}>{list.tracks.length} 首歌曲</Text>
                </Pressable>
              );
            })}
            {!available.length ? (
              <Text style={styles.body}>请先创建播放列表</Text>
            ) : null}
          </ScrollView>
          <Text style={styles.body}>与远程同步或订阅的共享歌单不会显示</Text>
          {addingError ? (
            <Text accessibilityRole="alert">{addingError}</Text>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions>
          {creating ? <>
            <PaperButton onPress={() => { setCreating(false); setAddingError(''); }}>取消创建</PaperButton>
            <PaperButton onPress={() => {
              const title = newPlaylistName.trim();
              if (!title) { setAddingError('请输入歌单名称'); return; }
              const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
              try {
                setLists(updatePlaylists(previous => [...previous, { id, title, tracks: [] }]));
                setCreating(false);
                setNewPlaylistName('');
                setAddingError('');
              } catch (cause) {
                setAddingError(cause instanceof Error ? cause.message : '创建歌单失败');
              }
            }}>创建</PaperButton>
          </> : <PaperButton onPress={() => setCreating(true)}>创建歌单</PaperButton>}
          {!creating ? <PaperButton onPress={() => onClose(didAdd.current)}>取消</PaperButton> : null}
          <PaperButton
            disabled={creating || (batch && !selectedPlaylistId)}
            onPress={() => {
              if (batch && selectedPlaylistId) {
                const selected = readPlaylists().find(list => list.id === selectedPlaylistId);
                if (!selected) { setAddingError('歌单已删除，请重新选择'); return; }
                if (!addToPlaylist(selected)) return;
                onClose(true);
                return;
              }
              if (!saveSingleSelection()) return;
              onClose(didAdd.current);
            }}
          >
            确认
          </PaperButton>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

function Search({ navigation }: StackScreenProps<Routes, 'Search'>) {
  const [input, setInput] = useState('');
  const playback = usePlayback();
  const [resultMessage, setResultMessage] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<VideoResult[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const [history, setHistory] = useState(readSearchHistory);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [focused, setFocused] = useState(false);
  const [confirmHistory, setConfirmHistory] = useState<string | null>(null);
  const [resolvingVideo, setResolvingVideo] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [resultMenu, setResultMenu] = useState<string | null>(null);
  const [addingVideos, setAddingVideos] = useState<VideoResult[] | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const pageInFlight = useRef(false);
  const toggleSelected = (id: string) =>
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const exitSelectMode = () => {
    setSelectMode(false);
    setSelected(new Set());
  };
  const resolveController = useRef<AbortController | null>(null);

  useEffect(() => () => resolveController.current?.abort(), []);

  useEffect(() => {
    if (!focused || !input.trim()) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      getSearchSuggestions(input.trim(), controller.signal)
        .then(items => {
          if (!controller.signal.aborted) setSuggestions(items);
        })
        .catch(() => {
          if (!controller.signal.aborted) setSuggestions([]);
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [focused, input]);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    searchVideos(query, page, controller.signal)
      .then(({ videos, hasMore: more }) => {
        if (controller.signal.aborted) return;
        setResults(previous =>
          page === 1 ? videos : [...previous, ...videos.filter(video => !previous.some(item => item.bvid === video.bvid))],
        );
        setHasMore(more);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          pageInFlight.current = false;
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [query, page, retry]);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    setUsers([]);
    searchUsers(query, controller.signal)
      .then(items => {
        if (!controller.signal.aborted) setUsers(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUsers([]);
      });
    return () => controller.abort();
  }, [query, retry]);

  function submit(value = input) {
    if (!value.trim()) return;
    const term = value.trim();
    const shared = shareLink(term);
    if (shared) {
      setFocused(false);
      navigation.navigate('SharedPreview', shared);
      return;
    }
    let bvid: string | null;
    let mid: number | null;
    let favoriteId: number | null;
    let collection: ReturnType<typeof collectionFromText>;
    try {
      bvid = videoIdFromText(term);
      mid = uploaderIdFromText(term);
      favoriteId = favoriteIdFromText(term);
      collection = collectionFromText(term);
    } catch (cause) {
      setVideoError(cause instanceof Error ? cause.message : '链接无效');
      return;
    }
    const shortUrl = b23Url(term);
    if (bvid || mid || favoriteId || collection || shortUrl) {
      resolveController.current?.abort();
      const controller = new AbortController();
      resolveController.current = controller;
      setResolvingVideo(true);
      setVideoError('');
      setFocused(false);
      const resolved = shortUrl
        ? resolveB23(shortUrl, controller.signal)
        : Promise.resolve(term);
      resolved
        .then(async url => {
          const collectionLink = collectionFromText(url);
          if (collectionLink) {
            if (!controller.signal.aborted)
              navigation.navigate('Collection', collectionLink);
            return;
          }
          const folder = favoriteIdFromText(url);
          if (folder) {
            if (!controller.signal.aborted)
              navigation.navigate('Favorite', { id: folder, title: '收藏夹' });
            return;
          }
          const targetMid = uploaderIdFromText(url);
          if (targetMid) {
            if (!controller.signal.aborted)
              navigation.navigate('Uploader', {
                user: { mid: targetMid, uname: String(targetMid) },
              });
            return;
          }
          const id = videoIdFromText(url);
          if (!id)
            throw new Error('短链接未包含可识别的视频、收藏夹或用户空间');
          const video = await getVideo(id, controller.signal);
          if (!controller.signal.aborted)
            navigation.navigate('Player', { video });
        })
        .catch((cause: Error) => {
          if (!controller.signal.aborted) setVideoError(cause.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setResolvingVideo(false);
        });
      return;
    }
    resolveController.current?.abort();
    setResolvingVideo(false);
    setVideoError('');
    const next = [
      term,
      ...history.filter(item => item.toLowerCase() !== term.toLowerCase()),
    ].slice(0, 10);
    saveSearchHistory(next);
    setHistory(next);
    setInput(term);
    setFocused(false);
    setResults([]);
    setResultMessage('');
    exitSelectMode();
    setHasMore(false);
    setQuery(term);
    setPage(1);
    setRetry(value => value + 1);
  }

  function loadMore() {
    if (!query || focused || !hasMore || loading || error || pageInFlight.current) return;

    pageInFlight.current = true;
    setPage(value => value + 1);
  }

  function row(video: VideoResult, index: number) {
    const duration =
      typeof video.duration === 'number'
        ? `${Math.floor(video.duration / 60)}:${String(video.duration % 60).padStart(2, '0')}`
        : video.duration;
    const key = `${video.bvid}:${index}`;
    return (
      <View key={key} style={styles.searchResultRow}>
        <Pressable
          accessibilityRole="button"
          style={styles.playlistTrackPress}
          onPress={() => {
            if (selectMode) toggleSelected(video.bvid);
            else if (
              MULTIPAGE_VIDEO_KEYWORDS.some(keyword =>
                video.title.includes(keyword),
              )
            )
              navigation.navigate('MultiPage', { video });
            else playback.playAddedTrack(video);
          }}
          onLongPress={() => {
            if (!selectMode) {
              setSelectMode(true);
              setSelected(new Set([video.bvid]));
            }
          }}
        >
          <Text style={styles.searchResultIndex}>
            {selectMode ? (selected.has(video.bvid) ? '☑' : '□') : index + 1}
          </Text>
          {video.pic ? (
            <Image
              source={{
                uri: video.pic.startsWith('//')
                  ? `https:${video.pic}`
                  : video.pic,
                headers: mediaHeaders,
              }}
              style={styles.listArtwork}
            />
          ) : (
            <View style={styles.listArtwork}>
              <Text style={styles.artworkSymbol}>♫</Text>
            </View>
          )}
          <View style={styles.listText}>
            <Text numberOfLines={2} style={styles.label}>
              {video.title}
            </Text>
            <Text numberOfLines={1} style={styles.body}>
              {video.author}
              {duration ? ` · ${duration}` : ''}
            </Text>
          </View>
        </Pressable>
        {!selectMode ? (
          <Menu
            visible={resultMenu === key}
            onDismiss={() => setResultMenu(null)}
            anchor={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${video.title}的操作`}
                style={styles.playerIconButton}
                onPress={() => setResultMenu(key)}
              >
                <Text style={styles.playerIcon}>⋮</Text>
              </Pressable>
            }
          >
            <Menu.Item
              title="下一首播放"
              onPress={() => {
                setResultMenu(null);
                if (
                  MULTIPAGE_VIDEO_KEYWORDS.some(keyword =>
                    video.title.includes(keyword),
                  )
                )
                  navigation.navigate('MultiPage', { video });
                else if (playback.queueNext(video))
                  setResultMessage('已添加到下一首播放');
                else navigation.navigate('Player', { video });
              }}
            />
            <Menu.Item
              title="查看详细信息"
              onPress={() => {
                setResultMenu(null);
                navigation.navigate('MultiPage', { video });
              }}
            />
            <Menu.Item
              title="添加到歌单"
              onPress={() => {
                setResultMenu(null);
                setAddingVideos([video]);
              }}
            />
            {video.mid ? (
              <Menu.Item
                title="查看 UP 主作品"
                onPress={() => {
                  setResultMenu(null);
                  navigation.navigate('Uploader', {
                    user: { mid: video.mid!, uname: video.author },
                  });
                }}
              />
            ) : null}
          </Menu>
        ) : null}
      </View>
    );
  }
  const formatFans = (count?: number) =>
    count === undefined
      ? ''
      : count >= 10000
        ? `${(count / 10000).toFixed(1)}万`
        : String(count);

  return (
    <Page
      maxWidth={MAX_WIDTH.search}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;

        if (contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.3) loadMore();
      }}
    >
      <Title>搜索</Title>
      <Searchbar
        style={styles.searchBar}
        placeholder="关键词 / b23.tv / 视频链接 / av / BV"
        accessibilityLabel="搜索哔哩哔哩视频"
        value={input}
        onChangeText={setInput}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={() => submit()}
        onIconPress={() => submit()}
        onClearIconPress={() => setInput('')}
        loading={loading || resolvingVideo}
        returnKeyType="search"
      />
      {focused && input.trim()
        ? suggestions.map(item => (
            <Button key={item} label={item} onPress={() => submit(item)} />
          ))
        : null}
      {!query && !focused ? (
        <>
          <SearchHistory
            searchHistory={history.map(text => ({
              id: text,
              text,
              timestamp: 0,
            }))}
            onHistoryPress={submit}
            onClearHistory={() => setConfirmHistory('')}
            onRemoveHistoryItem={setConfirmHistory}
            onDismiss={() => setFocused(false)}
            panelVisible={false}
          />
        </>
      ) : null}
      {confirmHistory !== null ? (
        <View accessibilityRole="alert">
          <Text>
            {confirmHistory
              ? `确定要删除「${confirmHistory}」吗？`
              : '确定要清空搜索历史吗？'}
          </Text>
          <Button label="取消" onPress={() => setConfirmHistory(null)} />
          <Button
            label="确定"
            onPress={() => {
              const next = confirmHistory
                ? history.filter(item => item !== confirmHistory)
                : [];
              saveSearchHistory(next);
              setHistory(next);
              setConfirmHistory(null);
            }}
          />
        </View>
      ) : null}
      {query ? <Text style={styles.subheading}>{query}的搜索结果</Text> : null}
      {users.length ? (
        <View>
          <Text style={styles.subheading}>相关 UP 主</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.searchUsers}
          >
            {users.map(user => (
              <Pressable
                key={user.mid}
                accessibilityRole="button"
                style={
                  users.length === 1
                    ? styles.searchUserSingle
                    : styles.searchUserCard
                }
                onPress={() => navigation.navigate('Uploader', { user })}
              >
                {user.upic ? (
                  <Image
                    source={{
                      uri: user.upic.startsWith('//')
                        ? `https:${user.upic}`
                        : user.upic,
                      headers: mediaHeaders,
                    }}
                    style={styles.searchUserAvatar}
                  />
                ) : (
                  <Image
                    source={require('./features/search/bilibili-default-avatar.jpg')}
                    style={styles.searchUserAvatar}
                  />
                )}
                <View
                  style={
                    users.length === 1 ? styles.searchUserSingleText : undefined
                  }
                >
                  <Text numberOfLines={1} style={styles.searchUserName}>
                    {user.uname}
                  </Text>
                  <Text numberOfLines={1} style={styles.body}>
                    {formatFans(user.fans)} 粉丝
                    {users.length === 1 && user.videos !== undefined
                      ? ` · ${user.videos} 投稿`
                      : ''}
                  </Text>
                  {users.length === 1 && user.usign ? (
                    <Text numberOfLines={2} style={styles.body}>
                      {user.usign}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={styles.subheading}>相关视频</Text>
        </View>
      ) : null}
      {selectMode ? (
        <View style={styles.playlistSelectionActions}>
          <PaperButton onPress={exitSelectMode}>取消</PaperButton>
          <PaperButton
            onPress={() =>
              setSelected(new Set(results.map(video => video.bvid)))
            }
          >
            全选
          </PaperButton>
          <PaperButton
            disabled={!selected.size}
            onPress={() => {
              setAddingVideos(
                results.filter(video => selected.has(video.bvid)),
              );
            }}
          >
            添加 {selected.size} 首
          </PaperButton>
        </View>
      ) : null}
      {resultMessage ? (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {resultMessage}
        </Text>
      ) : null}
      {results.map(row)}
      <PlaylistPicker
        visible={addingVideos !== null}
        batch={selectMode}
        videos={addingVideos ?? []}
        onClose={completed => {
          setAddingVideos(null);
          if (completed && selectMode) exitSelectMode();
        }}
      />
      {loading || resolvingVideo ? (
        <ActivityIndicator accessibilityLabel="搜索中" />
      ) : null}
      {videoError ? (
        <>
          <Text accessibilityRole="alert" style={styles.body}>
            {videoError}
          </Text>
          <Button label="重试视频" onPress={() => submit(input)} />
        </>
      ) : null}
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.body}>
            {error}
          </Text>
          <Button label="重试" onPress={() => setRetry(value => value + 1)} />
        </>
      ) : null}
      {query && !results.length && !loading && !error ? (
        <Text style={styles.body}>没有找到视频</Text>
      ) : null}
      {hasMore && !loading && !error ? (
        <Button label="加载更多" onPress={loadMore} />
      ) : null}
    </Page>
  );
}

type HomeNavigation = StackScreenProps<Routes, 'Search'>['navigation'];

// 与原版 formatDurationToHHMMSS 保持一致，避免引入原版时间模块的全局 locale 副作用。
function formatLibraryDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  const rest = `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`;

  return hours ? `${String(hours).padStart(2, '0')}:${rest}` : rest;
}

function RemoteLibraryTab({
  navigation,
  tab,
  active,
  refreshRef,
  loadMoreRef,
  onRefreshComplete,
}: {
  navigation: HomeNavigation;
  tab: 1 | 2 | 3;
  active: boolean;
  refreshRef: React.MutableRefObject<(() => void) | null>;
  loadMoreRef: React.MutableRefObject<(() => void) | null>;
  onRefreshComplete: () => void;
}) {
  const [folders, setFolders] = useState<
    Awaited<ReturnType<typeof getFavoriteFolders>>
  >([]);
  const [collections, setCollections] = useState<FollowedCollection[]>([]);
  const [videos, setVideos] = useState<FavoriteMedia[]>([]);
  const [count, setCount] = useState(0);
  const [more, setMore] = useState(false);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [missingMpFolder, setMissingMpFolder] = useState(false);
  const accountCookie = useSyncExternalStore(subscribeBilibiliCookie, readBilibiliCookie, readBilibiliCookie);
  const [displayedCookie, setDisplayedCookie] = useState(accountCookie);
  const previousCookie = useRef(accountCookie);
  const pageInFlight = useRef(false);
  const { columns, isGrid, coverSize } = useLibraryGrid();
  const colors = usePaperTheme().colors;
  useEffect(() => {
    if (!active) return;

    const refresh = () => {
      pageInFlight.current = true;
      setPage(1);
      setRetry(value => value + 1);
    };

    refreshRef.current = refresh;

    return () => { if (refreshRef.current === refresh) refreshRef.current = null; };
  }, [active, refreshRef]);

  const loadMore = useCallback(() => {
    if (!active || !accountCookie || displayedCookie !== accountCookie || !more || loading || error || pageInFlight.current) return;

    pageInFlight.current = true;
    setPage(value => value + 1);
  }, [active, accountCookie, displayedCookie, more, loading, error]);

  useEffect(() => {
    if (!active) return;

    loadMoreRef.current = loadMore;

    return () => { if (loadMoreRef.current === loadMore) loadMoreRef.current = null; };
  }, [active, loadMore, loadMoreRef]);

  useFocusEffect(
    useCallback(() => {
      if (!active) {
        pageInFlight.current = false;
        setLoading(false);

        return;
      }

      const controller = new AbortController();
      const changedAccount = previousCookie.current !== accountCookie;
      previousCookie.current = accountCookie;

      if (changedAccount) {
        setFolders([]);
        setCollections([]);
        setVideos([]);
        setCount(0);
        setMore(false);
        setError('');
        setMissingMpFolder(false);
        setDisplayedCookie(accountCookie);
        pageInFlight.current = false;

        if (page !== 1) {
          setPage(1);

          return () => controller.abort();
        }
      }

      if (!accountCookie) {
        pageInFlight.current = false;
        setLoading(false);
        onRefreshComplete();

        return () => controller.abort();
      }
      setLoading(true);
      setError('');
      const load = async () => {
        const account = await getAccount(controller.signal);

        if (controller.signal.aborted || readBilibiliCookie() !== accountCookie) return;
        if (!account.isLogin) throw new Error('登录状态已失效，请重新登录');
        if (tab === 2) {
          const result = await getFollowedCollections(
            account.mid,
            page,
            controller.signal,
          );
          if (controller.signal.aborted || readBilibiliCookie() !== accountCookie) return;
          setCollections(previous =>
            page === 1 ? result.list : [...previous, ...result.list.filter(item => !previous.some(existing => existing.id === item.id && existing.attr === item.attr))],
          );
          setCount(result.count);
          setMore(result.hasMore);
          return;
        }
        const result = await getFavoriteFolders(account.mid, controller.signal);
        if (controller.signal.aborted || readBilibiliCookie() !== accountCookie) return;
        setFolders(result);
        if (tab === 3) {
          const mpFolder = result.find(folder =>
            folder.title.startsWith('[mp]'),
          );
          setMissingMpFolder(!mpFolder);
          if (!mpFolder) {
            setVideos([]);
            setMore(false);
            return;
          }
          const contents = await getFavoritePage(
            mpFolder.id,
            page,
            controller.signal,
          );
          if (controller.signal.aborted || readBilibiliCookie() !== accountCookie) return;
          setVideos(previous =>
            page === 1
              ? (contents.medias ?? [])
              : [...previous, ...(contents.medias ?? []).filter(item => !previous.some(existing => existing.id === item.id))],
          );
          setCount(mpFolder.media_count);
          setMore(contents.has_more);
        }
      };
      void load()
        .catch((cause: Error) => {
          if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) setError(cause.message);
        })
        .finally(() => {
          if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) {
            pageInFlight.current = false;
            setLoading(false);
            onRefreshComplete();
          }
        });
      return () => controller.abort();
    }, [active, tab, page, retry, onRefreshComplete, accountCookie]),
  );

  if (!accountCookie)
    return (
      <View style={styles.libraryLoginState}>
        <PaperText variant="titleMedium" style={{ textAlign: 'center' }}>登录 bilibili 账号后才能查看合集</PaperText>
        <PaperButton mode="contained" onPress={() => navigation.navigate('Account', { openQr: true })}>登录</PaperButton>
      </View>
    );

  if (displayedCookie !== accountCookie)
    return <ActivityIndicator accessibilityLabel="加载音乐库" />;

  const row = (
    key: string,
    title: string,
    detail: string,
    onPress: () => void,
    cover?: string,
    disabled = false,
  ) => (
    <View
      key={key}
      style={isGrid ? { width: `${100 / columns}%`, padding: 6 } : undefined}
    >
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        style={[styles.playlistLibraryItem, isGrid && { borderRadius: 16, padding: 8, backgroundColor: colors.elevation.level1 }]}
        onPress={onPress}
      >
        <View style={[styles.playlistLibraryItemContent, isGrid && styles.playlistLibraryGridContent]}>
          <PlaylistLibraryArtwork list={{ id: key, title, coverUrl: cover }} size={isGrid ? coverSize : 48} />
          <View style={[styles.listText, isGrid && { width: '100%' }]}>
            <PaperText variant="titleMedium" numberOfLines={isGrid ? 2 : tab === 1 ? 1 : undefined}>{title}</PaperText>
            <PaperText variant="bodySmall">{detail}</PaperText>
          </View>
          {!isGrid ? <PaperIcon source="arrow-right" size={24} /> : null}
        </View>
      </Pressable>
      {!isGrid ? <Divider /> : null}
    </View>
  );
  const displayedFolders = folders.filter(
    folder => !folder.title.startsWith('[mp]'),
  );
  return (
    <>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {tab === 1
            ? '我的收藏夹'
            : tab === 2
              ? '我的合集/收藏夹追更'
              : '分P视频'}
        </Text>
        <Text style={styles.body}>
          {tab === 1 ? folders.length : count}{' '}
          {tab === 1 ? '个收藏夹' : tab === 2 ? '个追更' : '个分 P 视频'}
        </Text>
      </View>
      {tab === 1 ? (
        <Searchbar
          placeholder="搜索我的收藏夹内容"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => {
            const term = query.trim();
            if (term && folders[0]) {
              navigation.navigate('FavoriteSearch', {
                id: folders[0].id,
                query: term,
              });
              setQuery('');
            }
          }}
          style={styles.searchBar}
        />
      ) : null}
      <View style={isGrid ? styles.libraryGrid : undefined}>
        {tab === 1
          ? displayedFolders.map(folder =>
              row(
                String(folder.id),
                folder.title,
                `${folder.media_count} 首歌曲`,
                () =>
                  navigation.navigate('Favorite', {
                    id: folder.id,
                    title: folder.title,
                  }),
              ),
            )
          : null}
        {tab === 2
          ? collections.map(item =>
              row(
                `${item.attr}:${item.id}`,
                item.title,
                `${item.state === 0 ? (item.upper?.name ?? '') : '已失效'} •${item.media_count} 首歌曲`,
                () =>
                  item.attr === 0
                    ? navigation.navigate('Collection', {
                        id: item.id,
                        type: 'collection',
                      })
                    : navigation.navigate('Favorite', {
                        id: item.id,
                        title: item.title,
                      }),
                item.cover,
                item.state === 1,
              ),
            )
          : null}
        {tab === 3
          ? videos.map(item =>
              row(
                item.bvid || String(item.id),
                item.title,
                `${item.upper?.name ?? ''} •${item.duration ? formatLibraryDuration(item.duration) : ''}`,
                () =>
                  navigation.navigate('MultiPage', {
                    video: {
                      bvid: item.bvid,
                      title: item.title,
                      author: item.upper?.name ?? '',
                      pic: item.cover,
                    },
                  }),
                item.cover,
                !item.bvid,
              ),
            )
          : null}
      </View>
      {loading ? <ActivityIndicator accessibilityLabel="加载音乐库" /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.body}>
            {error}
          </Text>
          <Button label="重试" onPress={() => setRetry(value => value + 1)} />
        </>
      ) : null}
      {!loading && !error && tab === 3 && missingMpFolder ? (
        <>
          <Text style={styles.emptyText}>
            未找到分 P 视频收藏夹，请先创建一个收藏夹，并以 [mp] 开头
          </Text>
          <Button label="刷新" onPress={() => setRetry(value => value + 1)} />
        </>
      ) : null}
      {!loading &&
      !error &&
      !missingMpFolder &&
      ((tab === 1 && !displayedFolders.length) ||
        (tab === 2 && !collections.length) ||
        (tab === 3 && !videos.length)) ? (
        <Text style={styles.emptyText}>
          {tab === 1 ? '没有收藏夹' : tab === 2 ? '暂无追更' : '没有分 P 视频'}
        </Text>
      ) : null}
      {more && !loading && !error ? (
        <Button label="加载更多" onPress={loadMore} />
      ) : null}
    </>
  );
}

/** 原版封面与占位 UI，供库和歌单头部共用。 */
function PlaylistLibraryArtwork({ list, size }: { list: Pick<LocalPlaylist, 'id' | 'title' | 'coverUrl'>; size: number }) {
  return <SourceArtwork id={list.id} title={list.title} cover={list.coverUrl} size={size} />;
}

/** 详情头部沿用原版封面占位和紧凑布局尺寸。 */
function PlaylistHeroArtwork({ id, title, cover, sidebar = false }: { id: string; title: string; cover?: string; sidebar?: boolean }) {
  const { isCompact } = useResponsiveLayout();

  return <PlaylistLibraryArtwork list={{ id, title, coverUrl: cover }} size={sidebar ? 220 : isCompact ? 88 : 120} />;
}

function PlaylistHeroTitle({ title }: { title: string }) {
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => { setExpanded(false); setMessage(''); }, [title]);

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => setExpanded(value => !value)} onLongPress={() => {
      try { Clipboard.setString(title); setMessage('已复制标题到剪贴板'); }
      catch { setMessage('复制失败'); }
    }}>
      <Text numberOfLines={expanded ? undefined : 2} style={styles.playlistTitle}>{title}</Text>
    </Pressable>
    {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
  </>;
}

function LibraryTabIcon({ index, selected, color, active, inactive }: { index: number; selected: boolean; color: string; active: string; inactive: string }) {
  if (index === 0) return <Svg width={24} height={24} viewBox="0 0 24 24">
    {selected ? <Path fill={color} fillRule="evenodd" d="M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM7 7H9V9H7ZM11 7H17V9H11ZM7 11H9V13H7ZM11 11H17V13H11ZM7 15H9V17H7ZM11 15H17V17H11Z" /> : <><Rect x={4} y={4} width={16} height={16} rx={1} stroke={color} strokeWidth={2} fill="none" /><Path fill={color} d="M7 7H9V9H7ZM11 7H17V9H11ZM7 11H9V13H7ZM11 11H17V13H11ZM7 15H9V17H7ZM11 15H17V17H11Z" /></>}
  </Svg>;

  if (index === 3) return <Svg width={24} height={24} viewBox="0 0 24 24">
    {selected ? <Path fill={color} fillRule="evenodd" d="M3 5H9L11 7H20Q22 7 22 9V19Q22 21 20 21H4Q2 21 2 19V7Q2 5 3 5ZM10 10V18L16 14Z" /> : <><Path d="M3 7Q3 6 4 6H9L11 8H20Q21 8 21 9V19Q21 20 20 20H4Q3 20 3 19Z" stroke={color} strokeWidth={2} fill="none" /><Path fill={color} d="M10 10V18L16 14Z" /></>}
  </Svg>;

  return <PaperIcon source={selected ? active : inactive} size={24} color={color} />;
}

function LibraryTabScroll({ active, refreshing, onRefresh, onLoadMore, children }: { active: boolean; refreshing: boolean; onRefresh: () => void; onLoadMore?: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();

  return <View style={[StyleSheet.absoluteFill, { opacity: active ? 1 : 0 }]} pointerEvents={active ? 'auto' : 'none'} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH.content, alignSelf: 'center', paddingLeft: insets.left + 16, paddingRight: insets.right + 16, paddingBottom: insets.bottom + 24 }}
      refreshControl={<RefreshControl refreshing={active && refreshing} onRefresh={onRefresh} />}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;

        if (active && !refreshing && contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.3) onLoadMore?.();
      }}
    >
      <View style={{ flexGrow: 1 }}>{children}</View>
    </ScrollView>
  </View>;
}

function LibraryHome({ navigation }: { navigation: HomeNavigation }) {
  const colors = usePaperTheme().colors;
  const insets = useSafeAreaInsets();
  const pureWhite = usePureWhiteBackground();
  const { width: libraryWidth, fontScale } = useResponsiveLayout();
  const [tab, setTab] = useState(0);
  const activeTabRef = useRef(0);
  const [visitedTabs, setVisitedTabs] = useState([true, false, false, false]);
  const [refreshing, setRefreshing] = useState(false);
  const remoteRefresh = useRef<(() => void) | null>(null);
  const remoteLoadMore = useRef<(() => void) | null>(null);
  const finishRefresh = useCallback(() => setRefreshing(false), []);
  const [lists, setLists] = useState(readPlaylists);
  const [favorites, setFavorites] = useState(readFavorites);
  const [listQuery, setListQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<
    'create' | 'subscribe' | 'external' | 'merge' | null
  >(null);
  const [mergeSources, setMergeSources] = useState<Set<string>>(
    () => new Set(),
  );
  const [externalSource, setExternalSource] =
    useState<ExternalSource>('netease');
  const [dialogValue, setDialogValue] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [dialogError, setDialogError] = useState('');
  const { columns, isGrid, coverSize } = useLibraryGrid();
  const filteredLists = lists.filter(list =>
    list.title
      .toLocaleLowerCase()
      .includes(listQuery.trim().toLocaleLowerCase()),
  );
  function submitDialog() {
    const value = dialogValue.trim();
    if (dialog === 'merge') {
      if (!value || mergeSources.size < 2) {
        setDialogError('请输入歌单名称并选择至少两个源歌单');
        return;
      }
      const selectedIds = [...mergeSources];
      const accountId = readBBPlayerSession()?.account.id;
      const available = readPlaylists().filter(
        list =>
          !list.sourceIds &&
          (!list.shareId || (!!accountId && list.shareAccountId === accountId)),
      );
      if (selectedIds.some(id => !available.some(list => list.id === id))) {
        setDialogError('源歌单已变化，请重新选择');
        return;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      try {
      setLists(
        updatePlaylists(previous => [
          ...previous,
          { id, title: value, tracks: [], sourceIds: selectedIds },
        ]),
      );
      } catch (cause) {
        setDialogError(cause instanceof Error ? cause.message : '保存歌单失败');
        return;
      }
      setDialog(null);
      setDialogValue('');
      setDialogError('');
      setMergeSources(new Set());
      navigation.navigate('Playlist', { id });
      return;
    }
    if (dialog === 'external') {
      const parsed = parseExternalPlaylistInfo(value);
      const id = parsed?.id ?? value;
      if (!/^\d+$/.test(id)) {
        setDialogError('请输入有效的数字歌单 ID 或链接');
        return;
      }
      setDialog(null);
      setDialogValue('');
      setDialogError('');
      navigation.navigate('ExternalImport', {
        id,
        source: parsed?.source ?? externalSource,
      });
      return;
    }
    if (dialog === 'create') {
      if (!value) {
        setDialogError('请输入歌单名称');
        return;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      try {
      setLists(
        updatePlaylists(previous => [
          ...previous,
          { id, title: value, tracks: [] },
        ]),
      );
      } catch (cause) {
        setDialogError(cause instanceof Error ? cause.message : '保存歌单失败');
        return;
      }
      setDialog(null);
      setDialogValue('');
      setDialogError('');
      navigation.navigate('Playlist', { id });
      return;
    }
    const shared = shareLink(value);
    const id =
      shared?.id ??
      value.match(
        /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
      )?.[0];
    if (!id) {
      setDialogError('请输入有效的共享歌单链接或歌单 ID');
      return;
    }
    setDialog(null);
    setDialogValue('');
    setDialogError('');
    navigation.navigate('SharedPreview', {
      id,
      inviteCode: inviteCode.trim() || shared?.inviteCode,
    });
    setInviteCode('');
  }
  useFocusEffect(
    useCallback(() => {
      setLists(readPlaylists());
      setFavorites(readFavorites());
    }, []),
  );
  useEffect(() => subscribePlaylists(() => setLists(readPlaylists())), []);
  const refreshLibrary = () => {
    if (refreshing) return;

    if (tab === 0) {
      setLists(readPlaylists());
      setFavorites(readFavorites());

      return;
    }
    if (!remoteRefresh.current) return;

    setRefreshing(true);
    remoteRefresh.current();
  };

  const selectLibraryTab = (next: number) => {
    const target = Math.max(0, Math.min(3, next));

    activeTabRef.current = target;
    if (target !== tab) {
      remoteRefresh.current = null;
      remoteLoadMore.current = null;
    }

    setVisitedTabs(previous => previous[target] ? previous : previous.map((value, index) => index === target || value));
    setRefreshing(false);
    setTab(target);
  };

  const librarySwipe = usePanGesture({
    enabled: dialog === null && !menuOpen,
    activeOffsetX: [-18, 18],
    failOffsetY: [-12, 12],
    runOnJS: true,
    onDeactivate: event => {
      if (event.canceled) return;

      if (event.translationX < -55 || event.velocityX < -500) selectLibraryTab(tab + 1);
      else if (event.translationX > 55 || event.velocityX > 500) selectLibraryTab(tab - 1);
    },
  });

  return (
    <View style={[styles.page, pureWhite ? { backgroundColor: '#fff' } : null, { paddingTop: insets.top + 12 }]}>
      <View style={{ width: '100%', maxWidth: MAX_WIDTH.content, alignSelf: 'center', paddingLeft: insets.left + 16, paddingRight: insets.right + 16 }}>
      <Title>音乐库</Title>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={styles.libraryTabs}>
        {[
          { label: '播放列表', active: 'list-box', inactive: 'list-box-outline' },
          { label: '收藏夹', active: 'star-box-multiple', inactive: 'star-box-multiple-outline' },
          { label: '合集', active: 'folder', inactive: 'folder-outline' },
          { label: '分 p', active: 'folder-play', inactive: 'folder-play-outline' },
        ].map(({ label, active, inactive }, index) => (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === index }}
            style={[
              styles.libraryTab,
              { width: Math.max((Math.min(libraryWidth, MAX_WIDTH.content) - 32) / 4, 80 * fontScale), borderBottomColor: tab === index ? colors.onSecondaryContainer : 'transparent' },
            ]}
            onPress={() => selectLibraryTab(index)}
          >
            <LibraryTabIcon index={index} selected={tab === index} active={active} inactive={inactive} color={tab === index ? colors.onSecondaryContainer : colors.onSurface} />
            <PaperText numberOfLines={1} style={{ color: tab === index ? colors.onSecondaryContainer : colors.onSurface, fontSize: 14 }}>{label}</PaperText>
          </Pressable>
        ))}
      </ScrollView>
      </View>
      <GestureDetector gesture={librarySwipe}>
      <View collapsable={false} style={{ flex: 1 }}>
      <LibraryTabScroll active={tab === 0} refreshing={refreshing} onRefresh={() => { if (activeTabRef.current === 0) refreshLibrary(); }}>
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>播放列表</Text>
            <View style={styles.libraryHeaderActions}>
              <Text style={styles.body}>{lists.length} 个播放列表</Text>
              <Menu
                visible={menuOpen}
                onDismiss={() => setMenuOpen(false)}
                anchor={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="播放列表操作"
                    onPress={() => setMenuOpen(true)}
                    style={styles.playerIconButton}
                  >
                    <Text style={styles.playerIcon}>＋</Text>
                  </Pressable>
                }
              >
                <Menu.Item
                  title="新建播放列表"
                  onPress={() => {
                    setMenuOpen(false);
                    setDialogValue('');
                    setDialogError('');
                    setDialog('create');
                  }}
                />
                <Menu.Item
                  title="订阅共享歌单"
                  onPress={() => {
                    setMenuOpen(false);
                    setDialogValue('');
                    setDialogError('');
                    setInviteCode('');
                    setDialog('subscribe');
                  }}
                />
                <Menu.Item
                  title="导入外部歌单"
                  onPress={() => {
                    setMenuOpen(false);
                    setDialogValue('');
                    setDialogError('');
                    setDialog('external');
                  }}
                />
                <Menu.Item
                  title="动态合并歌单"
                  onPress={() => {
                    setMenuOpen(false);
                    setDialogValue('');
                    setDialogError('');
                    setMergeSources(new Set());
                    setDialog('merge');
                  }}
                />
                <Menu.Item
                  title="管理播放列表"
                  onPress={() => {
                    setMenuOpen(false);
                    navigation.navigate('Library');
                  }}
                />
              </Menu>
            </View>
          </View>
          <Searchbar
            placeholder="搜索播放列表"
            value={listQuery}
            onChangeText={setListQuery}
            style={styles.searchBar}
          />
          <View style={isGrid ? styles.libraryGrid : undefined}>
            {readBilibiliCookie() && !listQuery.trim() ? (
              <View
                style={
                  isGrid
                    ? { width: `${100 / columns}%`, padding: 6 }
                    : undefined
                }
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="稍后再看，与 B 站稍后再看同步，远程歌单"
                  style={[styles.playlistLibraryItem, isGrid && { borderRadius: 16, padding: 8, backgroundColor: colors.elevation.level1 }]}
                  onPress={() => navigation.navigate('ToView')}
                >
                  <View style={[styles.playlistLibraryItemContent, isGrid && styles.playlistLibraryGridContent]}>
                    <PlaylistLibraryArtwork list={{ id: '1145141919810', title: '稍后再看' }} size={isGrid ? coverSize : 48} />
                    <View style={[styles.listText, isGrid && { width: '100%' }]}>
                      <PaperText variant="titleMedium" numberOfLines={isGrid ? 2 : undefined}>稍后再看</PaperText>
                      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, flexWrap: 'wrap' }}>
                        <PaperText variant="bodySmall" numberOfLines={2} style={{ flexShrink: 1 }}>与 B 站「稍后再看」同步</PaperText>
                        <PaperIcon source="cloud" size={13} color={colors.primary} />
                      </View>
                    </View>
                    {!isGrid ? <PaperIcon source="arrow-right" size={24} /> : null}
                  </View>
                </Pressable>
                {!isGrid ? <Divider /> : null}
              </View>
            ) : null}
            {filteredLists.map(list => (
              <View
                key={list.id}
                style={
                  isGrid
                    ? { width: `${100 / columns}%`, padding: 6 }
                    : undefined
                }
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${list.title}，${list.tracks.length} 首歌曲${list.isPinned ? '，已置顶' : ''}${list.shareId ? '，共享歌单' : list.sourceIds ? '，动态合并歌单' : list.remoteSource ? '，远程歌单' : ''}`}
                  style={[styles.playlistLibraryItem, isGrid && { borderRadius: 16, padding: 8, backgroundColor: colors.elevation.level1 }]}
                  onPress={() =>
                    navigation.navigate('Playlist', { id: list.id })
                  }
                >
                  <View style={[styles.playlistLibraryItemContent, isGrid && styles.playlistLibraryGridContent]}>
                    <PlaylistLibraryArtwork list={list} size={isGrid ? coverSize : 48} />
                    <View style={[styles.listText, isGrid && { width: '100%' }]}>
                      <PaperText variant="titleMedium" numberOfLines={isGrid ? 2 : undefined}>{list.title}</PaperText>
                      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, flexWrap: 'wrap' }}>
                        <PaperText variant="bodySmall" numberOfLines={2} style={{ flexShrink: 1 }}>{list.tracks.length} 首歌曲</PaperText>
                        {list.isPinned ? <PaperIcon source="pin" size={13} color={colors.primary} /> : null}
                        {list.shareId ? <PaperIcon source="account-group" size={13} color={colors.primary} /> : list.sourceIds ? <PaperIcon source="merge" size={13} color={colors.primary} /> : list.remoteSource || /^bilibili:(favorite|collection|series|multi_page):/.test(list.id) ? <PaperIcon source="cloud" size={13} color={colors.primary} /> : null}
                      </View>
                    </View>
                    {!isGrid ? <PaperIcon source="arrow-right" size={24} /> : null}
                  </View>
                </Pressable>
                {!isGrid ? <Divider /> : null}
              </View>
            ))}
          </View>
          {!filteredLists.length &&
          (!readBilibiliCookie() || !!listQuery.trim()) ? (
            <Text style={styles.emptyText}>没有播放列表</Text>
          ) : null}
          <Portal>
            <Dialog visible={dialog !== null} onDismiss={() => setDialog(null)}>
              <Dialog.Title>
                {dialog === 'merge'
                  ? '动态合并歌单'
                  : dialog === 'create'
                    ? '新建播放列表'
                    : dialog === 'external'
                      ? '输入外部歌单信息'
                      : '订阅共享歌单'}
              </Dialog.Title>
              <Dialog.Content>
                <TextInput
                  autoFocus
                  accessibilityLabel={
                    dialog === 'create' || dialog === 'merge'
                      ? '播放列表名称'
                      : dialog === 'external'
                        ? '外部歌单 ID 或链接'
                        : '分享链接或歌单 ID'
                  }
                  placeholder={
                    dialog === 'create' || dialog === 'merge'
                      ? '输入播放列表名称'
                      : dialog === 'external'
                        ? '输入歌单 ID 或链接'
                        : '输入分享链接或歌单 ID'
                  }
                  style={styles.input}
                  value={dialogValue}
                  onChangeText={value => {
                    setDialogValue(value);
                    const parsed = parseExternalPlaylistInfo(value);
                    if (parsed) setExternalSource(parsed.source);
                  }}
                  onSubmitEditing={submitDialog}
                />
                {dialog === 'merge' ? (
                  <>
                    <Text style={styles.body}>
                      选择至少两个源歌单，显示时动态合并并自动去重。
                    </Text>
                    <ScrollView style={styles.dialogList}>
                      {lists
                        .filter(
                          list =>
                            !list.sourceIds &&
                            (!list.shareId ||
                              (!!readBBPlayerSession() &&
                                list.shareAccountId ===
                                  readBBPlayerSession()?.account.id)),
                        )
                        .map(list => (
                          <Pressable
                            key={list.id}
                            accessibilityRole="checkbox"
                            accessibilityState={{
                              checked: mergeSources.has(list.id),
                            }}
                            style={styles.dialogOption}
                            onPress={() =>
                              setMergeSources(previous => {
                                const next = new Set(previous);
                                if (next.has(list.id)) next.delete(list.id);
                                else next.add(list.id);
                                return next;
                              })
                            }
                          >
                            <Text style={styles.label}>
                              {mergeSources.has(list.id) ? '☑' : '□'}{' '}
                              {list.title}
                            </Text>
                            <Text style={styles.body}>
                              {list.tracks.length} 首歌曲
                            </Text>
                          </Pressable>
                        ))}
                    </ScrollView>
                  </>
                ) : null}
                {dialog === 'external' ? (
                  <View style={styles.playlistActions}>
                    {(['netease', 'qq'] as const).map(source => (
                      <PaperButton
                        key={source}
                        mode={
                          externalSource === source ? 'contained' : 'outlined'
                        }
                        onPress={() => setExternalSource(source)}
                      >
                        {source === 'netease' ? '网易云音乐' : 'QQ 音乐'}
                      </PaperButton>
                    ))}
                  </View>
                ) : null}
                {dialog === 'subscribe' ? (
                  <TextInput
                    accessibilityLabel="编辑者邀请码（可选）"
                    placeholder="编辑者邀请码（可选）"
                    style={styles.input}
                    value={inviteCode}
                    onChangeText={setInviteCode}
                  />
                ) : null}
                {dialogError ? (
                  <Text accessibilityRole="alert">{dialogError}</Text>
                ) : null}
              </Dialog.Content>
              <Dialog.Actions>
                <PaperButton onPress={() => setDialog(null)}>取消</PaperButton>
                <PaperButton onPress={submitDialog}>
                  {dialog === 'create' || dialog === 'merge' ? '创建' : '继续'}
                </PaperButton>
              </Dialog.Actions>
            </Dialog>
          </Portal>
          {favorites.length && !listQuery.trim() ? (
            <>
              <Text style={styles.subheading}>本地收藏</Text>
              {favorites.map((video, index) => (
                <Pressable
                  key={`${video.bvid}:${index}`}
                  style={styles.listRow}
                  onPress={() => navigation.navigate('Player', { video })}
                >
                  <View style={styles.listText}>
                    <Text style={styles.label}>{video.title}</Text>
                    <Text style={styles.body}>{video.author}</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))}
            </>
          ) : null}
        </>
      </LibraryTabScroll>
      {([1, 2, 3] as const).map(index => visitedTabs[index] ? (
        <LibraryTabScroll key={index} active={tab === index} refreshing={refreshing} onRefresh={() => { if (activeTabRef.current === index) refreshLibrary(); }} onLoadMore={() => { if (activeTabRef.current === index) remoteLoadMore.current?.(); }}>
        <RemoteLibraryTab
          navigation={navigation}
          tab={index}
          active={tab === index}
          refreshRef={remoteRefresh}
          loadMoreRef={remoteLoadMore}
          onRefreshComplete={finishRefresh}
        />
        </LibraryTabScroll>
      ) : null)}
      </View>
      </GestureDetector>
    </View>
  );
}

const sharedFailureLabels = { title: '更新元数据', add: '添加曲目', remove: '删除曲目', reorder: '重新排序' } as const;

/** 与原版一致，支持查看当前账号或当前歌单的失败操作并重新加入同步。 */
function SharedSyncFailures({ accountId, shareId }: { accountId?: string; shareId?: string }) {
  const [, setRevision] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => subscribeSharedSyncFailures(() => setRevision(value => value + 1)), []);
  const failures = accountId ? readSharedSyncFailures().filter(item => item.accountId === accountId && (!shareId || item.shareId === shareId)) : [];

  if (!failures.length && !visible) return null;

  return <>
    {failures.length ? <Pressable accessibilityRole="button" accessibilityLabel="歌单同步失败" style={styles.profileMenuRow} onPress={() => setVisible(true)}>
      <Text style={styles.menuIcon}>!</Text><Text style={styles.listText}>歌单同步失败</Text><Text style={styles.chevron}>›</Text>
    </Pressable> : null}
    <Portal><Dialog visible={visible} onDismiss={() => setVisible(false)}>
      <Dialog.Title>同步失败记录</Dialog.Title>
      <Dialog.ScrollArea><ScrollView style={{ maxHeight: 320 }}>
        {failures.length ? failures.map(item => <View key={`${item.kind}:${item.accountId}:${item.shareId}:${item.id}`} style={{ paddingVertical: 10 }}>
          <Text>{sharedFailureLabels[item.kind]}</Text><Text style={styles.body}>{dayjs(item.operationAt).format('YYYY-MM-DD HH:mm')}</Text>
        </View>) : <Text style={styles.body}>暂无失败记录</Text>}
      </ScrollView></Dialog.ScrollArea>
      <Dialog.Actions><PaperButton onPress={() => setVisible(false)}>关闭</PaperButton><PaperButton disabled={!failures.length} onPress={() => { if (accountId) retrySharedSyncFailures(accountId, shareId); setVisible(false); }}>全部重试</PaperButton></Dialog.Actions>
    </Dialog></Portal>
  </>;
}

function MyHome({ navigation }: { navigation: HomeNavigation }) {
  const pureWhite = usePureWhiteBackground();
  const activeSuit = useSyncExternalStore(subscribeInstalledSuits, readActiveSuit, readActiveSuit);
  const avatarIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveAvatarIndex, readActiveAvatarIndex);
  const [avatarFrame, setAvatarFrame] = useState<string>();

  useEffect(() => {
    let active = true;
    setAvatarFrame(undefined);

    if (!activeSuit || pureWhite) return;
    void readSuitAvatarFrame(activeSuit, avatarIndex).then(value => { if (active) setAvatarFrame(value); });

    return () => { active = false; };
  }, [activeSuit, avatarIndex, pureWhite]);

  const [profile, setProfile] = useState<{ uname: string; face?: string }>();
  const [session, setSession] = useState(readBBPlayerSession);
  const [records, setRecords] = useState(readPlayHistory);

  useEffect(() => {
    const listener = storage.addOnValueChangedListener(key => {
      if (key === 'bbplayer.session') setSession(readBBPlayerSession());
    });

    return () => listener.remove();
  }, []);
  const { isTwoPane } = useResponsiveLayout();
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      setSession(readBBPlayerSession());
      setRecords(readPlayHistory());
      if (readBilibiliCookie())
        getAccount(controller.signal)
          .then(account => {
            if (!controller.signal.aborted && account.isLogin)
              setProfile(account);
          })
          .catch(() => {});
      else setProfile(undefined);
      return () => controller.abort();
    }, []),
  );
  const completed = records.filter(record => record.completed);
  const heatmap = useMemo(
    () =>
      Object.fromEntries(
        groupHistoryByDate(records).map(([key, entries]) => [
          key,
          entries.length,
        ]),
      ),
    [records],
  );
  const hours =
    completed.reduce((sum, record) => sum + (record.duration ?? 0), 0) / 3600;
  const entries: { label: string; symbol: string; open: () => void }[] = [
    {
      label: '最近常听',
      symbol: '◷',
      open: () => navigation.navigate('Recent'),
    },
    {
      label: '我的关注',
      symbol: '♡',
      open: () => navigation.navigate('Following'),
    },
    {
      label: '下载',
      symbol: '↓',
      open: () => navigation.navigate('Downloads'),
    },
    {
      label: '稍后再看',
      symbol: '◷',
      open: () =>
        navigation.navigate(readBilibiliCookie() ? 'ToView' : 'Account'),
    },
    {
      label: '那月今日',
      symbol: '▦',
      open: () =>
        navigation.navigate('History', {
          date: dayjs().subtract(1, 'month').format('YYYY-MM-DD'),
        }),
    },
  ];
  const listeningRecord = (
    <View style={styles.listText}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>听歌记录</Text>
        <Button
          label="全部统计 ›"
          onPress={() => navigation.navigate('History', { ranking: true })}
        />
      </View>
      <View style={styles.metrics}>
        <View>
          <Text style={styles.metricValue}>{completed.length}</Text>
          <Text style={styles.body}>完整播放</Text>
        </View>
        <View>
          <Text style={styles.metricValue}>{hours.toFixed(1)}</Text>
          <Text style={styles.body}>听歌小时</Text>
        </View>
      </View>
      <WeeklyHeatMap
        data={heatmap}
        cellSize={16}
        cellGap={4}
        cellRadius={4}
        initialScrollEnd
        locale="zh-cn"
        weekStartsOn={1}
        scheme="light"
        cellColor={{ 1: '#e0cbea', 2: '#c5a5d6', 3: '#a77fbe', 4: '#684683' }}
        cellDefaultColor="#eee7f0"
        headerTextColor="#756b78"
        sidebarTextColor="#756b78"
        onCellPress={({ date }) =>
          navigation.navigate('History', {
            date: dayjs(date).format('YYYY-MM-DD'),
          })
        }
      />
      <Text style={styles.heatmapHint}>
        时长仅统计完整播放 · 点击日期查看历史
      </Text>
    </View>
  );
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.sectionHeader}>
        <Title>我的</Title>
        <Button label="设置" onPress={() => navigation.navigate('Settings')} />
      </View>
      <View style={isTwoPane ? styles.profileColumns : undefined}>
        <View style={isTwoPane ? styles.profilePrimaryColumn : undefined}>
          <Pressable
            accessibilityRole="button"
            style={styles.profileRow}
            onPress={() => navigation.navigate('Account')}
          >
            <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
              <Image
                source={
                  profile?.face
                    ? { uri: profile.face }
                    : require('./features/search/bilibili-default-avatar.jpg')
                }
                style={styles.profileAvatar}
              />
              {avatarFrame && !pureWhite ? <Image pointerEvents="none" source={{ uri: avatarFrame }} style={{ position: 'absolute', width: 86, height: 86 }} resizeMode="contain" /> : null}
            </View>
            <View style={styles.listText}>
              <Text style={styles.profileName}>
                {profile?.uname ?? '登录 Bilibili'}
              </Text>
              <Text style={styles.body}>
                {profile ? 'Bilibili 账号' : '登录后使用收藏夹、关注与稍后再看'}
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.accountBar}
            onPress={() => navigation.navigate('BBAccount')}
          >
            <Text style={styles.label}>BBPlayer 账号</Text>
            <Text style={styles.accountStatus}>
              {session?.account.name ?? '未登录'}　›
            </Text>
          </Pressable>
          {!isTwoPane ? listeningRecord : null}
          <Text style={styles.sectionTitle}>我的内容</Text>
          <SharedSyncFailures accountId={session?.account.id} />
          {entries.map(entry => (
            <Pressable
              key={entry.label}
              accessibilityRole="button"
              style={styles.profileMenuRow}
              onPress={entry.open}
            >
              <Text style={styles.menuIcon}>{entry.symbol}</Text>
              <Text style={styles.listText}>{entry.label}</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
        </View>
        {isTwoPane ? listeningRecord : null}
      </View>
    </Page>
  );
}

function Settings({ navigation }: StackScreenProps<Routes, 'Settings'>) {
  const row = (
    icon: string,
    title: string,
    description: string,
    onPress: () => void,
  ) => (
    <List.Item
      key={title}
      title={title}
      description={description}
      left={props => <List.Icon {...props} icon={icon} />}
      right={props => <List.Icon {...props} icon="chevron-right" />}
      onPress={onPress}
    />
  );
  const spacer = <Divider style={{ marginVertical: 4, backgroundColor: 'transparent' }} />;

  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>设置</Title></View>
      </View>
      <SettingsSectionTitle title="个性化" first />
      {row('palette', '外观与主题', '播放器样式、动态主题、启动动画', () =>
        navigation.navigate('AppearanceSettings'),
      )}
      {spacer}
      {row('play-circle', '播放', '播放行为、启动行为、音效', () =>
        navigation.navigate('PlaybackSettings'),
      )}
      {spacer}
      {row('cloud-outline', 'CDN 设置', '首选 CDN、节点测速', () =>
        navigation.navigate('CdnSettings'),
      )}
      {spacer}
      {row('text-box-outline', '歌词', '歌词源、样式', () =>
        navigation.navigate('LyricsSettings'),
      )}
      <SettingsSectionTitle title="媒体库与存储" />
      {row('harddisk', '下载与存储', '下载并发、存储占用、缓存清理', () =>
        navigation.navigate('StorageSettings'),
      )}
      <SettingsSectionTitle title="数据" />
      {row('cloud-sync', '数据与备份', '本地备份、WebDAV 云端备份', () =>
        navigation.navigate('Backup'),
      )}
      <SettingsSectionTitle title="账号" />
      {row('account-circle', 'Bilibili 账号', '登录、播放历史同步', () =>
        navigation.navigate('Account'),
      )}
      {spacer}
      {row('account-multiple', 'BBPlayer 账号', '共享歌单', () =>
        navigation.navigate('BBAccount'),
      )}
      <SettingsSectionTitle title="通用与关于" />
      {row('cog', '通用', '启动、歌单同步与维护', () =>
        navigation.navigate('GeneralSettings'),
      )}
      {spacer}
      {row('information', '关于 BBPlayer', '版本、项目主页', () =>
        navigation.navigate('AboutSettings'),
      )}
      {spacer}
      {row('coffee', '捐赠支持', '请开发者喝杯咖啡', () =>
        navigation.navigate('DonationSettings'),
      )}
    </Page>
  );
}

function StorageSettings({
  navigation,
}: StackScreenProps<Routes, 'StorageSettings'>) {
  const colors = usePaperTheme().colors;
  const [parallelism, setParallelism] = useState(readDownloadParallelism);
  const [visible, setVisible] = useState(false);
  const [usage, setUsage] =
    useState<Awaited<ReturnType<typeof getDownloadUsage>>>();
  const [temporaryUsage, setTemporaryUsage] = useState<Awaited<ReturnType<typeof getStaleExportUsage>>>();
  const [confirmTempCleanup, setConfirmTempCleanup] = useState(false);
  const [clearingTemp, setClearingTemp] = useState(false);
  const [coverDialog, setCoverDialog] = useState(false);
  const [coverProgress, setCoverProgress] = useState(getCoverProgress);
  useEffect(() => subscribeCoverProgress(() => setCoverProgress(getCoverProgress())), []);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setParallelism(readDownloadParallelism());
      setLoading(true);
      setError('');
      Promise.all([getDownloadUsage(), getStaleExportUsage()])
        .then(([result, temporary]) => {
          if (active) { setUsage(result); setTemporaryUsage(temporary); }
        })
        .catch(cause => {
          if (active)
            setError(
              cause instanceof Error ? cause.message : '读取下载占用失败',
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [refresh]),
  );
  const formatSize = (bytes: number) => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let value = Math.max(bytes, 0);
    let index = 0;
    while (value >= 1024 && index < units.length - 1) {
      value /= 1024;
      index++;
    }
    return `${value.toFixed(index ? 1 : 0)} ${units[index]}`;
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>下载与存储</Title></View>
      </View>
      <View style={styles.playbackSettingsContent}>
      <SettingsSectionTitle title="下载" first />
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>同时下载数量</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>当前 {parallelism} 个</PaperText>
        </View>
        <PaperIconButton icon="download-multiple" accessibilityLabel="同时下载数量" size={20} onPress={() => setVisible(true)} />
      </View>
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>下载管理</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>查看任务、离线歌曲与删除下载</PaperText>
        </View>
        <PaperIconButton icon="chevron-right" accessibilityLabel="下载管理" size={20} onPress={() => navigation.navigate('Downloads')} />
      </View>
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>下载缺失封面</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>为已下载的音乐补全封面</PaperText>
        </View>
        <PaperIconButton icon="image-sync" accessibilityLabel="下载缺失封面" size={20} onPress={() => { retryMissingCovers(); setCoverDialog(true); }} />
      </View>
      <SettingsSectionTitle title="存储" />
      <Pressable accessibilityRole="button" accessibilityLabel="应用私有目录" style={styles.settingsItem} onPress={() => navigation.navigate('PrivateData')}>
        <View style={styles.listText}>
          <Text style={styles.label}>应用私有目录</Text>
          <Text style={styles.body}>只读查看小程序文件</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
      {loading ? (
        <ActivityIndicator accessibilityLabel="计算下载占用" />
      ) : usage ? (
        <View style={styles.settingsItem}>
          <View style={styles.listText}>
            <Text style={styles.label}>已下载的音乐</Text>
            <Text style={styles.body}>
              {usage.count} 个任务
              {usage.missing ? ` · ${usage.missing} 个文件缺失` : ''}
            </Text>
          </View>
          <Text style={styles.label}>{formatSize(usage.bytes)}</Text>
        </View>
      ) : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Text style={styles.body}>
        这里只统计小程序下载音频和超过一天的遗留导出副本；宿主管理的缓存和其他数据未计入。
      </Text>
      {temporaryUsage ? (
        <View style={styles.settingsItem}>
          <View style={styles.listText}>
            <Text style={styles.label}>遗留导出临时文件</Text>
            <Text style={styles.body}>{temporaryUsage.count} 个目录 · {formatSize(temporaryUsage.bytes)}</Text>
          </View>
          <PaperButton disabled={!temporaryUsage.count || loading || clearingTemp} onPress={() => setConfirmTempCleanup(true)}>清理</PaperButton>
        </View>
      ) : null}
      <PaperButton
        disabled={loading}
        onPress={() => setRefresh(value => value + 1)}
      >
        刷新占用
      </PaperButton>
      </View>
      <Portal>
        <Dialog visible={coverDialog} onDismiss={() => setCoverDialog(false)}>
          <Dialog.Title>下载缺失封面</Dialog.Title>
          <Dialog.Content>
            <Text>{coverProgress.busy ? '正在检查和下载封面' : '封面检查完成'}</Text>
            <Text style={styles.body}>已处理 {coverProgress.succeeded + coverProgress.failed}/{coverProgress.total} · 已有封面 {coverProgress.succeeded} · 未获取 {coverProgress.failed}</Text>
            {coverProgress.busy ? <ActivityIndicator /> : null}
          </Dialog.Content>
          <Dialog.Actions>
            {!coverProgress.busy && coverProgress.failed ? <PaperButton onPress={retryMissingCovers}>重试未获取</PaperButton> : null}
            <PaperButton onPress={() => setCoverDialog(false)}>关闭</PaperButton>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={confirmTempCleanup} dismissable={!clearingTemp} onDismiss={() => setConfirmTempCleanup(false)}>
          <Dialog.Title>清理遗留导出文件？</Dialog.Title>
          <Dialog.Content><Text>将删除超过一天的遗留导出临时副本。已下载音乐和正在进行的导出不会删除。</Text>{error ? <Text accessibilityRole="alert">{error}</Text> : null}</Dialog.Content>
          <Dialog.Actions>
            <PaperButton disabled={clearingTemp} onPress={() => setConfirmTempCleanup(false)}>取消</PaperButton>
            <PaperButton disabled={clearingTemp} loading={clearingTemp} onPress={() => {
              setClearingTemp(true);
              setError('');
              void clearStaleExports().then(() => { setConfirmTempCleanup(false); setRefresh(value => value + 1); }).catch(cause => setError(cause instanceof Error ? cause.message : '清理失败')).finally(() => setClearingTemp(false));
            }}>清理</PaperButton>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={visible} onDismiss={() => setVisible(false)}>
          <Dialog.Title>同时下载数量</Dialog.Title>
          <Dialog.Content>
            {(
              [
                { value: 1, label: '1 个（稳妥）' },
                { value: 2, label: '2 个' },
                { value: 3, label: '3 个' },
                { value: 6, label: '6 个（最快）' },
              ] as const
            ).map(option => (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: parallelism === option.value }}
                style={styles.dialogOption}
                onPress={() => {
                  saveDownloadParallelism(option.value);
                  downloads.setParallelism(option.value);
                  setParallelism(option.value);
                  setVisible(false);
                }}
              >
                <Text style={styles.body}>
                  {parallelism === option.value ? '●' : '○'} {option.label}
                </Text>
              </Pressable>
            ))}
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setVisible(false)}>取消</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function formatPrivateFileSize(size: number) {
  if (size < 1024) return `${size} B`;

  if (size < 1024 ** 2) return `${(size / 1024).toFixed(1)} KB`;

  if (size < 1024 ** 3) return `${(size / 1024 ** 2).toFixed(1)} MB`;

  return `${(size / 1024 ** 3).toFixed(1)} GB`;
}

/** 只浏览以小程序 appid 隔离的文档和缓存目录，不暴露宿主目录。 */
function PrivateData({ navigation }: StackScreenProps<Routes, 'PrivateData'>) {
  const colors = usePaperTheme().colors;
  const [parts, setParts] = useState<string[]>([]);
  const [entries, setEntries] = useState<{ name: string; directory: boolean; size: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const roots = useMemo(() => [
    { name: '文档', path: `${FS.DocumentDirectoryPath}/${appConfig.appid}` },
    { name: '缓存', path: `${FS.CachesDirectoryPath}/${appConfig.appid}` },
  ], []);

  useEffect(() => navigation.addListener('beforeRemove', event => {
    if (!parts.length) return;
    event.preventDefault();
    setParts(current => current.slice(0, -1));
  }), [navigation, parts]);

  useEffect(() => {
    let active = true;
    const root = roots.find(item => item.name === parts[0]);

    setError('');

    if (!root) {
      setEntries(roots.map(item => ({ name: item.name, directory: true, size: 0 })));
      setLoading(false);

      return () => { active = false; };
    }

    setLoading(true);
    const directory = [root.path, ...parts.slice(1)].join('/');
    void FS.exists(directory).then(exists => exists ? FS.readDir(directory) : []).then(items => {
      if (!active) return;
      setEntries(items.filter(item => item.name !== '.' && item.name !== '..' && !/[\\/]/.test(item.name) && (item.isFile() || item.isDirectory())).map(item => ({ name: item.name, directory: item.isDirectory(), size: item.size || 0 })).sort((a, b) => Number(b.directory) - Number(a.directory) || a.name.localeCompare(b.name)));
    }).catch(() => { if (active) { setEntries([]); setError('读取目录失败'); } }).finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [parts, roots]);

  const back = () => parts.length ? setParts(current => current.slice(0, -1)) : navigation.goBack();

  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={back} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>应用私有目录</Title></View>
      </View>
      <View style={styles.privateDataHeader}>
        <PaperText variant="titleSmall" numberOfLines={2}>/{parts.join('/')}</PaperText>
        <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>只读 · 小程序文件</PaperText>
      </View>
      {parts.length ? <List.Item title="上级目录" left={props => <List.Icon {...props} icon="arrow-up-left" />} right={props => <List.Icon {...props} icon="chevron-right" />} onPress={back} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="读取目录中" /> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {!loading && !error && !entries.length ? <Text style={styles.emptyText}>此目录为空</Text> : null}
      {!loading ? entries.map(item => <List.Item
        key={item.name}
        title={item.name}
        accessibilityLabel={item.directory ? `打开目录 ${item.name}` : `${item.name}，${formatPrivateFileSize(item.size)}`}
        left={props => <List.Icon {...props} icon={item.directory ? 'folder' : 'file-outline'} />}
        right={props => item.directory ? <List.Icon {...props} icon="chevron-right" /> : <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant, alignSelf: 'center' }}>{formatPrivateFileSize(item.size)}</PaperText>}
        onPress={item.directory ? () => setParts(current => [...current, item.name]) : undefined}
      />) : null}
    </Page>
  );
}

function usePureWhiteBackground() {
  return useSyncExternalStore(
    subscribePureWhiteBackground,
    readPureWhiteBackground,
    readPureWhiteBackground,
  );
}

function AppearanceSettings({
  navigation,
}: StackScreenProps<Routes, 'AppearanceSettings'>) {
  const colors = usePaperTheme().colors;
  const pureWhite = usePureWhiteBackground();
  const [installedSuits, setInstalledSuits] = useState(readInstalledSuits);
  const activeSuit = useSyncExternalStore(subscribeInstalledSuits, readActiveSuit, readActiveSuit);
  const avatarIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveAvatarIndex, readActiveAvatarIndex);
  const [avatarFrames, setAvatarFrames] = useState<Awaited<ReturnType<typeof listSuitAvatarFrames>>>([]);
  const sliderIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveSliderIndex, readActiveSliderIndex);
  const [sliderThumbs, setSliderThumbs] = useState<Awaited<ReturnType<typeof listSuitSliderThumbs>>>([]);
  const skinIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveSkinIndex, readActiveSkinIndex);
  const [suitSkins, setSuitSkins] = useState<Awaited<ReturnType<typeof listSuitSkins>>>([]);
  const bootCardIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveBootCardIndex, readActiveBootCardIndex);
  const [bootCards, setBootCards] = useState<Awaited<ReturnType<typeof listSuitBootCards>>>([]);
  const thumbUpIndex = useSyncExternalStore(subscribeInstalledSuits, () => readActiveDecorationIndex('thumbup'), () => readActiveDecorationIndex('thumbup'));
  const loadingIndex = useSyncExternalStore(subscribeInstalledSuits, () => readActiveDecorationIndex('loading'), () => readActiveDecorationIndex('loading'));
  const [thumbUps, setThumbUps] = useState<Awaited<ReturnType<typeof listSuitDecorations>>>([]);
  const [loadingAssets, setLoadingAssets] = useState<Awaited<ReturnType<typeof listSuitDecorations>>>([]);
  const [deletingSuit, setDeletingSuit] = useState<string | null>(null);
  const [skinError, setSkinError] = useState('');

  useEffect(() => subscribeInstalledSuits(() => setInstalledSuits(readInstalledSuits())), []);

  useEffect(() => {
    let active = true;
    setAvatarFrames([]);
    setSliderThumbs([]);
    setSuitSkins([]);
    setBootCards([]);
    setThumbUps([]);
    setLoadingAssets([]);

    if (!activeSuit || pureWhite) return;
    void listSuitAvatarFrames(activeSuit).then(value => { if (active) setAvatarFrames(value); });
    void listSuitSliderThumbs(activeSuit).then(value => { if (active) setSliderThumbs(value); });
    void listSuitSkins(activeSuit).then(value => { if (active) setSuitSkins(value); });
    void listSuitBootCards(activeSuit).then(value => { if (active) setBootCards(value); });
    void listSuitDecorations(activeSuit, 'thumbup').then(value => { if (active) setThumbUps(value); });
    void listSuitDecorations(activeSuit, 'loading').then(value => { if (active) setLoadingAssets(value); });

    return () => { active = false; };
  }, [activeSuit, pureWhite]);

  const barStyle = useSyncExternalStore(
    subscribeNowPlayingBarStyle,
    readNowPlayingBarStyle,
    readNowPlayingBarStyle,
  );

  const [barDialog, setBarDialog] = useState(false);
  const [backgroundDialog, setBackgroundDialog] = useState(false);

  const backgroundStyle = useSyncExternalStore(
    subscribePlayerBackgroundStyle,
    readPlayerBackgroundStyle,
    readPlayerBackgroundStyle,
  );
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>外观与主题</Title></View>
      </View>
      <View style={styles.playbackSettingsContent}>
      <SettingsSectionTitle title="显示" first />
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>纯白背景</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>仅用于墨水屏</PaperText>
        </View>
        <Switch
          accessibilityLabel="纯白背景"
          value={pureWhite}
          onValueChange={savePureWhiteBackground}
        />
      </View>
      <SettingsSectionTitle title="播放器" />
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>显示音频频谱</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>小程序播放器暂不支持实时音频频谱。</PaperText>
        </View>
        <Switch accessibilityLabel="显示音频频谱，暂不可用" value={false} disabled />
      </View>
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>选择底部播放条样式</PaperText>
        <PaperIconButton icon="palette" size={20} accessibilityLabel={`底部播放条样式：${barStyle === 'float' ? '悬浮' : '沉浸'}`} onPress={() => setBarDialog(true)} />
      </View>
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>选择播放器背景样式</PaperText>
        <PaperIconButton icon="palette" size={20} accessibilityLabel={`播放器背景样式：${backgroundStyle === 'fluid' ? '流体效果' : '普通渐变'}`} onPress={() => setBackgroundDialog(true)} />
      </View>
      <Portal>
        <Dialog
          visible={backgroundDialog}
          onDismiss={() => setBackgroundDialog(false)}
        >
          <Dialog.Title>播放器背景样式</Dialog.Title>
          <Dialog.Content>
            {(
              [
                { id: 'fluid', label: '流体效果（默认）' },
                { id: 'gradient', label: '普通渐变' },
              ] as const
            ).map(option => (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: backgroundStyle === option.id }}
                style={styles.dialogOption}
                onPress={() => {
                  savePlayerBackgroundStyle(option.id);
                  setBackgroundDialog(false);
                }}
              >
                <Text style={styles.body}>
                  {backgroundStyle === option.id ? '●' : '○'} {option.label}
                </Text>
              </Pressable>
            ))}
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setBackgroundDialog(false)}>
              取消
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={barDialog} onDismiss={() => setBarDialog(false)}>
          <Dialog.Title>底部播放条样式</Dialog.Title>
          <Dialog.Content>
            {(
              [
                { id: 'float', label: '悬浮（默认）' },
                { id: 'bottom', label: '沉浸' },
              ] as const
            ).map(option => (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: barStyle === option.id }}
                style={styles.dialogOption}
                onPress={() => {
                  saveNowPlayingBarStyle(option.id);
                  setBarDialog(false);
                }}
              >
                <Text style={styles.body}>
                  {barStyle === option.id ? '●' : '○'} {option.label}
                </Text>
              </Pressable>
            ))}
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setBarDialog(false)}>取消</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <SettingsSectionTitle title="主题" />
      <Text style={styles.label}>动态主题</Text>
      <Text style={styles.body}>
        {pureWhite ? '纯白背景开启时不可用' : '已支持标题、导航图标和头像框，其他装扮资源仍在迁移'}
      </Text>
      {installedSuits.map(suit => <View key={suit.id} style={styles.settingsItem}>
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: activeSuit === suit.id, disabled: pureWhite }} disabled={pureWhite} style={styles.listText} onPress={() => selectSuit(activeSuit === suit.id ? '' : suit.id)}><Text style={styles.label}>{activeSuit === suit.id ? '●' : '○'} {suit.name}</Text></Pressable>
        <PaperButton onPress={() => setDeletingSuit(suit.id)}>删除</PaperButton>
      </View>)}
      {activeSuit && !pureWhite && suitSkins.length ? <View>
        <Text style={styles.label}>应用主题</Text>
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: skinIndex === -1 }} style={styles.settingsItem} onPress={() => selectSkin(-1)}><Text style={styles.body}>{skinIndex === -1 ? '●' : '○'} 不使用主题皮肤</Text></Pressable>
        {suitSkins.map(skin => <Pressable key={skin.index} accessibilityRole="radio" accessibilityState={{ checked: skinIndex === skin.index }} style={styles.settingsItem} onPress={() => selectSkin(skin.index)}>{skin.uri ? <Image source={{ uri: skin.uri }} style={{ width: 40, height: 40 }} resizeMode="contain" /> : null}<Text style={styles.body}>{skinIndex === skin.index ? '●' : '○'} {skin.name}</Text></Pressable>)}
      </View> : null}
      {activeSuit && !pureWhite && avatarFrames.length ? <View>
        <Text style={styles.label}>头像框</Text>
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: avatarIndex === -1 }} style={styles.settingsItem} onPress={() => selectAvatarFrame(-1)}><Text style={styles.body}>{avatarIndex === -1 ? '●' : '○'} 不使用头像框</Text></Pressable>
        {avatarFrames.map(frame => <Pressable key={frame.index} accessibilityRole="radio" accessibilityState={{ checked: avatarIndex === frame.index }} style={styles.settingsItem} onPress={() => selectAvatarFrame(frame.index)}>{frame.uri ? <Image source={{ uri: frame.uri }} style={{ width: 40, height: 40 }} resizeMode="contain" /> : null}<Text style={styles.body}>{avatarIndex === frame.index ? '●' : '○'} {frame.name}</Text></Pressable>)}
      </View> : null}
      {activeSuit && !pureWhite && sliderThumbs.length ? <View>
        <Text style={styles.label}>滑块</Text>
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: sliderIndex === -1 }} style={styles.settingsItem} onPress={() => selectSliderThumb(-1)}><Text style={styles.body}>{sliderIndex === -1 ? '●' : '○'} 不使用主题滑块</Text></Pressable>
        {sliderThumbs.map(thumb => <Pressable key={thumb.index} accessibilityRole="radio" accessibilityState={{ checked: sliderIndex === thumb.index }} style={styles.settingsItem} onPress={() => selectSliderThumb(thumb.index)}>{thumb.uri ? <Image source={{ uri: thumb.uri }} style={{ width: 40, height: 40 }} resizeMode="contain" /> : null}<Text style={styles.body}>{sliderIndex === thumb.index ? '●' : '○'} {thumb.name}</Text></Pressable>)}
      </View> : null}
      {activeSuit && !pureWhite && bootCards.length ? <View>
        <Text style={styles.label}>启动海报</Text>
        {bootCards.map(card => <Pressable key={card.index} accessibilityRole="radio" accessibilityState={{ checked: bootCardIndex === card.index }} style={styles.settingsItem} onPress={() => selectBootCard(card.index)}>{card.uri ? <Image source={{ uri: card.uri }} style={{ width: 40, height: 54 }} resizeMode="cover" /> : null}<Text style={styles.body}>{bootCardIndex === card.index ? '●' : '○'} {card.name}</Text></Pressable>)}
      </View> : null}
      {activeSuit && !pureWhite ? ([{ kind: 'thumbup', label: '点赞动画', items: thumbUps, selected: thumbUpIndex }, { kind: 'loading', label: '刷新动画', items: loadingAssets, selected: loadingIndex }] as const).map(section => section.items.length ? <View key={section.kind}>
        <Text style={styles.label}>{section.label}</Text>
        {section.kind === 'loading' ? <Text style={styles.body}>刷新动画选择将在支持时生效。</Text> : null}
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: section.selected === -1 }} style={styles.settingsItem} onPress={() => selectDecoration(section.kind, -1)}><Text style={styles.body}>{section.selected === -1 ? '●' : '○'} 不使用{section.label}</Text></Pressable>
        {section.items.map(item => <Pressable key={item.index} accessibilityRole="radio" accessibilityState={{ checked: section.selected === item.index }} style={styles.settingsItem} onPress={() => selectDecoration(section.kind, item.index)}>{item.uri ? <Image source={{ uri: item.uri }} style={{ width: 40, height: 40 }} resizeMode="contain" /> : null}<Text style={styles.body}>{section.selected === item.index ? '●' : '○'} {item.name}</Text></Pressable>)}
      </View> : null) : null}
      {skinError ? <Text accessibilityRole="alert">{skinError}</Text> : null}
      <Portal><Dialog visible={deletingSuit !== null} onDismiss={() => setDeletingSuit(null)}><Dialog.Title>删除主题？</Dialog.Title><Dialog.Content><Text>将删除该主题已下载的资源。</Text></Dialog.Content><Dialog.Actions><PaperButton onPress={() => setDeletingSuit(null)}>取消</PaperButton><PaperButton onPress={() => { const id = deletingSuit; setDeletingSuit(null);

        if (id) void removeSuit(id).catch(() => setSkinError('删除主题失败，请重试')); }}>删除</PaperButton></Dialog.Actions></Dialog></Portal>
      <PaperButton disabled={pureWhite} onPress={() => navigation.navigate('ThemeSearch')}>
        添加主题
      </PaperButton>
      </View>
    </Page>
  );
}

function ThemeSearch({ navigation }: StackScreenProps<Routes, 'ThemeSearch'>) {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState({ keyword: '', page: 1, sequence: 0 });
  const [items, setItems] = useState<Awaited<ReturnType<typeof searchGarbSkins>>['items']>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<(typeof items)[number] | null>(null);
  const [detail, setDetail] = useState('');
  const [suitDetail, setSuitDetail] = useState<Awaited<ReturnType<typeof getGarbSuitDetail | typeof getGarbCollectionDetail>> | null>(null);
  const [installing, setInstalling] = useState(false);
  const [installMessage, setInstallMessage] = useState('');
  const installation = useRef<AbortController | null>(null);
  useEffect(() => () => { installation.current?.abort(); }, []);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    const request = selected.kind === 'collection' && selected.actId && selected.lotteryId
      ? getGarbCollectionDetail(selected.actId, selected.lotteryId, selected.name, controller.signal)
      : selected.kind === 'suit' && selected.itemId ? getGarbSuitDetail(selected.itemId, controller.signal) : null;

    if (!request) return;
    setDetail('正在读取装扮资源…');
    void request.then(result => {
      if (controller.signal.aborted) return;
      setSuitDetail(result);
      const categories = Object.values(result.suit_items ?? {}).filter(value => Array.isArray(value) && value.length > 0).length;
      setDetail(`包含 ${categories} 类装扮资源。`);
    }).catch(() => {
      if (!controller.signal.aborted) setDetail('暂时无法读取装扮资源。');
    });

    return () => controller.abort();
  }, [selected]);

  useEffect(() => {
    if (!search.keyword) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void searchGarbSkins(search.keyword, search.page, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setItems(previous => [...new Map((search.page === 1 ? result.items : [...previous, ...result.items]).map(item => [garbSearchKey(item), item])).values()]);
        setHasMore(result.hasMore);
      })
      .catch(cause => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : '主题搜索失败');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [search]);

  const submit = () => {
    const keyword = input.trim();

    if (!keyword) return;
    setItems([]);
    setHasMore(false);
    setSearch(previous => ({ keyword, page: 1, sequence: previous.sequence + 1 }));
  };

  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <Title>添加主题</Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      <Searchbar accessibilityLabel="主题名称" placeholder="输入主题名称搜索 B 站装扮" value={input} onChangeText={setInput} onSubmitEditing={submit} onIconPress={submit} />
      <PaperButton onPress={submit} disabled={loading}>搜索</PaperButton>
      {loading ? <ActivityIndicator accessibilityLabel="正在搜索主题" /> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {!loading && !error && !items.length ? <Text style={styles.emptyText}>{search.keyword ? '没有找到相关装扮' : '输入主题名称搜索 B 站装扮'}</Text> : null}
      {items.map(item => (
        <Pressable key={garbSearchKey(item)} accessibilityRole="button" accessibilityLabel={`${item.name}，${item.kind === 'collection' ? '收藏集' : item.kind === 'suit' ? '主题装扮' : '暂不支持的装扮类型'}`} style={styles.settingsItem} onPress={() => { setDetail(''); setSuitDetail(null); setInstallMessage(''); setSelected(item); }}>
          {item.coverUri ? <Image source={{ uri: item.coverUri.startsWith('//') ? `https:${item.coverUri}` : item.coverUri, headers: mediaHeaders }} style={styles.listArtwork} /> : <View style={styles.listArtwork} />}
          <View style={styles.listText}>
            <Text style={styles.label}>{item.name}</Text>
            <Text style={styles.body}>{item.kind === 'collection' ? '收藏集' : item.kind === 'suit' ? '主题装扮' : '暂不支持的装扮类型'}</Text>
          </View>
        </Pressable>
      ))}
      {hasMore ? <PaperButton disabled={loading} onPress={() => setSearch(previous => ({ ...previous, page: error ? previous.page : previous.page + 1, sequence: previous.sequence + 1 }))}>{error ? '重试加载' : '加载更多'}</PaperButton> : null}
      <Portal>
        <Dialog visible={selected !== null} onDismiss={() => { if (!installing) setSelected(null); }}>
          <Dialog.Title>{selected?.name}</Dialog.Title>
          <Dialog.Content>{detail ? <Text>{detail}</Text> : null}<Text>下载后可应用标题和导航图标，其他资源仍在迁移。</Text>{installMessage ? <Text>{installMessage}</Text> : null}</Dialog.Content>
          <Dialog.Actions>
            {suitDetail && (selected?.kind === 'suit' || selected?.kind === 'collection') ? <PaperButton disabled={installing} onPress={() => {
              const controller = new AbortController();
              installation.current = controller;
              setInstalling(true);
              setInstallMessage('正在下载主题资源…');
              void installSuit(suitDetail, selected.coverUri, controller.signal, (done, total) => setInstallMessage(`正在下载主题资源 ${done}/${total}`))
                .then(() => { if (!controller.signal.aborted) setInstallMessage('主题资源已下载，可在外观与主题中选择。'); })
                .catch((cause: Error) => { if (!controller.signal.aborted) setInstallMessage(cause.message); })
                .finally(() => { if (installation.current === controller) { installation.current = null; setInstalling(false); } });
            }}>下载资源</PaperButton> : null}
            <PaperButton onPress={() => { if (installing) { installation.current?.abort(); setInstallMessage('正在取消…'); } else setSelected(null); }}>{installing ? '取消下载' : '关闭'}</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function GeneralSettings({
  navigation,
}: StackScreenProps<Routes, 'GeneralSettings'>) {
  const colors = usePaperTheme().colors;
  const [startup, setStartup] = useState(readStartupScreen);
  const [expandSync, setExpandSync] = useState(
    () => readExpandMultiPageOnSync() ?? false,
  );
  const [visible, setVisible] = useState(false);
  const [debugLogging, setDebugLoggingState] = useState(readDebugLogging);
  const [sharingLog, setSharingLog] = useState(false);
  const [logError, setLogError] = useState('');
  useFocusEffect(
    useCallback(() => {
      setStartup(readStartupScreen());
      setExpandSync(readExpandMultiPageOnSync() ?? false);
      setDebugLoggingState(readDebugLogging());
    }, []),
  );
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>通用设置</Title></View>
      </View>
      <View style={styles.playbackSettingsContent}>
      <SettingsSectionTitle title="启动" first />
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>启动时进入</PaperText>
        <PaperIconButton icon="chevron-down" size={20} accessibilityLabel={`启动时进入：${startup === 'library' ? '音乐库' : '搜索'}`} onPress={() => setVisible(true)} />
      </View>
      <SettingsSectionTitle title="隐私与数据" />
      <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>小程序当前未接入原版崩溃报告和匿名统计。</PaperText>
      <SettingsSectionTitle title="歌单同步" />
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>同步时展开分 P 视频</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>同步 Bilibili 收藏夹 / 合集时，把分 P 视频展开为独立曲目</PaperText>
        </View>
        <Switch
          accessibilityLabel="同步时展开分 P 视频"
          value={expandSync}
          onValueChange={value => {
            saveExpandMultiPageOnSync(value);
            setExpandSync(value);
          }}
        />
      </View>
      <SettingsSectionTitle title="更新与维护" />
      <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>小程序更新由红糖云服管理。</PaperText>
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>分享今日运行日志</PaperText>
        <PaperIconButton icon="share-variant" accessibilityLabel="分享今日运行日志" size={20} disabled={sharingLog} loading={sharingLog} onPress={() => {
          if (sharingLog) return;
          setSharingLog(true);
          setLogError('');
          void shareTodayLog().catch(cause => setLogError(cause instanceof Error ? cause.message : '分享日志失败')).finally(() => setSharingLog(false));
        }} />
      </View>
      {logError ? <Text accessibilityRole="alert">{logError}</Text> : null}
      <SettingsSectionTitle title="开发者" />
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>打开 Debug 日志</PaperText>
        <Switch accessibilityLabel="打开 Debug 日志" value={debugLogging} onValueChange={value => { setDebugLogging(value); setDebugLoggingState(value); }} />
      </View>
      </View>
      <Portal>
        <Dialog visible={visible} onDismiss={() => setVisible(false)}>
          <Dialog.Title>启动时进入</Dialog.Title>
          <Dialog.Content>
            {(
              [
                { id: 'home', label: '搜索' },
                { id: 'library', label: '音乐库' },
              ] as const
            ).map(option => (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: startup === option.id }}
                style={styles.dialogOption}
                onPress={() => {
                  saveStartupScreen(option.id);
                  setStartup(option.id);
                  setVisible(false);
                }}
              >
                <Text style={styles.body}>
                  {startup === option.id ? '●' : '○'} {option.label}
                </Text>
              </Pressable>
            ))}
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setVisible(false)}>取消</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function CdnSettings({ navigation }: StackScreenProps<Routes, 'CdnSettings'>) {
  const playback = usePlayback();
  const [preference, setPreference] = useState(readCdnPreference);
  const [running, setRunning] = useState(false);
  const [sample, setSample] = useState('');
  const [error, setError] = useState('');
  const [results, setResults] = useState<
    { host: string; label: string; status: string }[]
  >([]);
  const operation = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      operation.current?.abort();
      operation.current = null;
    },
    [],
  );
  const cancel = () => {
    operation.current?.abort();
    operation.current = null;
    setRunning(false);
    setResults(items =>
      items.map(item => ({
        ...item,
        status:
          item.status === '等待测速' || item.status === '测速中…'
            ? '已取消'
            : item.status,
      })),
    );
  };
  const start = async () => {
    if (operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    const active = () =>
      operation.current === controller && !controller.signal.aborted;
    setRunning(true);
    setError('');
    setResults([]);
    const video = playback.video;
    const part = playback.selected;
    const useCurrent = video && part;
    setSample(useCurrent ? video.title : '预设视频 BV1fK4y1t7hj');
    try {
      const urls = await getAudioUrls(
        useCurrent ? video.bvid : 'BV1fK4y1t7hj',
        useCurrent ? part.cid : 196018899,
        controller.signal,
        readAudioQuality(),
      );
      if (!active()) return;
      const nodes = [
        ...new Map(urls.map(url => [new URL(url).hostname, url])).entries(),
      ];
      setResults(
        nodes.map(([host]) => ({
          host,
          label:
            CDN_OPTIONS.find(option => option.id === cdnProvider(host))
              ?.label ?? 'B 站分配节点',
          status: '等待测速',
        })),
      );
      for (const [host, url] of nodes) {
        if (!active()) break;
        const update = (status: string) => {
          if (active())
            setResults(items =>
              items.map(item =>
                item.host === host ? { ...item, status } : item,
              ),
            );
        };
        update('测速中…');
        try {
          const result = await measureCdnSpeed(url, controller.signal);
          update(
            `${result.megabytesPerSecond.toFixed(2)} MB/s · 响应 ${Math.round(result.latencyMs)} ms`,
          );
        } catch (cause) {
          update(cause instanceof Error ? cause.message : '测速失败');
        }
      }
    } catch (cause) {
      if (active())
        setError(cause instanceof Error ? cause.message : '获取测速节点失败');
    } finally {
      if (operation.current === controller) {
        operation.current = null;
        setRunning(false);
      }
    }
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <Title>CDN 设置</Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      <Text style={styles.settingsSection}>首选 CDN</Text>
      <Text style={styles.body}>
        优先使用所选服务商的常规节点，再尝试其他常规节点，最后尝试
        mcdn。对之后的播放和下载请求生效。
      </Text>
      {CDN_OPTIONS.map(option => (
        <Pressable
          key={option.id}
          accessibilityRole="radio"
          accessibilityState={{ checked: preference === option.id }}
          style={styles.settingsItem}
          onPress={() => {
            saveCdnPreference(option.id);
            setPreference(option.id);
          }}
        >
          <Text style={[styles.label, styles.listText]}>{option.label}</Text>
          <Text style={styles.body}>
            {preference === option.id ? '●' : '○'}
          </Text>
        </Pressable>
      ))}
      <Text style={styles.settingsSection}>CDN 测速</Text>
      <Text style={styles.body}>
        使用当前播放内容或预设视频逐个测试节点，每个节点最多采样约 2 MB，超时 8
        秒，会消耗网络流量。
      </Text>
      <Button
        label={running ? '取消测速' : '开始测速'}
        onPress={running ? cancel : () => void start()}
      />
      {sample ? <Text style={styles.body}>测速音源：{sample}</Text> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {results.map(item => (
        <View key={item.host} style={styles.settingsItem}>
          <View style={styles.listText}>
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.body}>
              {item.host}
              {'\n'}
              {item.status}
            </Text>
          </View>
        </View>
      ))}
    </Page>
  );
}

function PlaybackSettings({
  navigation,
}: StackScreenProps<Routes, 'PlaybackSettings'>) {
  const colors = usePaperTheme().colors;
  const playback = usePlayback();
  const [qualityMessage, setQualityMessage] = useState('');
  const loudnessEnabled = useSyncExternalStore(subscribeLoudness, readLoudnessEnabled, readLoudnessEnabled);
  const simultaneousPlayback = useSyncExternalStore(subscribeSimultaneousPlayback, readSimultaneousPlayback, readSimultaneousPlayback);
  const [defaultMode, setDefaultMode] = useState(readDefaultPlayerMode);
  const [quality, setQuality] = useState(readAudioQuality);
  const [sendHistory, setSendHistory] = useState(readSendPlayHistory);
  const [restorePosition, setRestorePosition] = useState(readRestorePosition);
  const [autoplay, setAutoplay] = useState(readAutoplayOnStart);
  const [visible, setVisible] = useState(false);
  const accountCookie = useSyncExternalStore(subscribeBilibiliCookie, readBilibiliCookie, readBilibiliCookie);
  const [qualityAccess, setQualityAccess] = useState(() => ({ cookie: accountCookie, ...resolveQualityAccount(!!accountCookie) }));
  const { loggedIn, vip: isVip } = qualityAccess.cookie === accountCookie ? qualityAccess : resolveQualityAccount(!!accountCookie);
  const [modeVisible, setModeVisible] = useState(false);
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      setDefaultMode(readDefaultPlayerMode());
      setQuality(readAudioQuality());
      setSendHistory(readSendPlayHistory());
      setRestorePosition(readRestorePosition());
      setAutoplay(readAutoplayOnStart());
      setQualityAccess({ cookie: accountCookie, ...resolveQualityAccount(!!accountCookie) });

      if (accountCookie)
        getAccount(controller.signal)
          .then(account => {
            if (!controller.signal.aborted && readBilibiliCookie() === accountCookie)
              setQualityAccess({ cookie: accountCookie, ...resolveQualityAccount(true, account) });
          })
          .catch(() => { /* 账号资料不可用时保留普通登录权限。 */ });

      return () => controller.abort();
    }, [accountCookie]),
  );
  const options = visibleAudioQualities(loggedIn, isVip);

  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>播放设置</Title></View>
      </View>
      <View style={styles.playbackSettingsContent}>
      <SettingsSectionTitle title="播放行为" first />
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>默认播放器</PaperText>
          <PaperText variant="bodySmall">仅影响之后开始的播放，歌单可单独设置偏好。</PaperText>
        </View>
        <PaperIconButton icon="chevron-down" size={20} accessibilityLabel={`默认播放器：${defaultMode === 'music' ? '音乐' : '播客'}`} onPress={() => setModeVisible(true)} />
      </View>
      <Pressable
        accessibilityRole="button"
        style={styles.playbackSettingsQuality}
        onPress={() => setVisible(true)}
      >
        <View style={styles.listText}>
          <PaperText>默认音质</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            无损和杜比需要大会员及设备支持，音轨不可用时自动降级
          </PaperText>
        </View>
        <Text style={styles.body}>
          {audioQualityLabel(quality)}
        </Text>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
      <View style={styles.playbackSettingsRow}>
        <View style={styles.listText}>
          <PaperText>响度均衡（实验性）</PaperText>
          <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>降低响度较高的歌曲音量，使歌曲之间音量更一致</PaperText>
        </View>
        <Switch accessibilityLabel="响度均衡" value={loudnessEnabled} onValueChange={saveLoudnessEnabled} />
      </View>
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>允许与其他软件同时播放</PaperText>
        <Switch accessibilityLabel="允许与其他软件同时播放" value={simultaneousPlayback} onValueChange={saveSimultaneousPlayback} />
      </View>
      <SettingsSectionTitle title="启动时行为" />
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>在应用启动时恢复上次播放进度</PaperText>
        <Switch
          accessibilityLabel="启动时恢复上次播放进度"
          value={restorePosition}
          onValueChange={value => {
            saveRestorePosition(value);
            setRestorePosition(value);
          }}
        />
      </View>
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>软件启动时自动播放（易社死）</PaperText>
        <Switch
          accessibilityLabel="启动时自动播放"
          value={autoplay}
          onValueChange={value => {
            saveAutoplayOnStart(value);
            setAutoplay(value);
          }}
        />
      </View>
      <SettingsSectionTitle title="播放记录" />
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: sendHistory }}
        style={styles.playbackSettingsRow}
        onPress={() => {
          const next = !sendHistory;
          setSendHistory(next);
          saveSendPlayHistory(next);
        }}
      >
        <View style={styles.listText}>
          <Text style={styles.label}>同步播放记录</Text>
          <Text style={styles.body}>将播放进度同步到 Bilibili</Text>
        </View>
        <Text style={styles.playerActionText}>
          {sendHistory ? '开启' : '关闭'}
        </Text>
      </Pressable>
      </View>
      <Portal>
        <Dialog visible={modeVisible} onDismiss={() => setModeVisible(false)}>
          <Dialog.Title>默认播放器</Dialog.Title>
          <Dialog.Content>
            {([{ id: 'music', label: '音乐' }, { id: 'podcast', label: '播客' }] as const).map(option => (
              <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: defaultMode === option.id }} style={styles.dialogOption} onPress={() => {
                saveDefaultPlayerMode(option.id);
                setDefaultMode(option.id);
                setModeVisible(false);
              }}>
                <Text style={styles.body}>{defaultMode === option.id ? '●' : '○'} {option.label}</Text>
              </Pressable>
            ))}
          </Dialog.Content>
          <Dialog.Actions><PaperButton onPress={() => setModeVisible(false)}>取消</PaperButton></Dialog.Actions>
        </Dialog>
        <Dialog visible={visible} onDismiss={() => setVisible(false)}>
          <Dialog.Title>音质</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={{ maxHeight: 440 }}>
              <AudioQualityStatus playback={playback} />
              <AudioQualityOptions options={options} selected={quality} loggedIn={loggedIn} isVip={isVip} onSelect={id => {
                  const result = playback.changeAudioQuality(id);
                  setQuality(id);
                  setQualityMessage(qualityChangeMessage(result));
              }} />
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setVisible(false)}>关闭</PaperButton>
          </Dialog.Actions>
        </Dialog>
        <Snackbar visible={!!qualityMessage} onDismiss={() => setQualityMessage('')} duration={4000}>{qualityMessage}</Snackbar>
      </Portal>
    </Page>
  );
}

function LyricsSettings({
  navigation,
}: StackScreenProps<Routes, 'LyricsSettings'>) {
  const [source, setSource] = useState(readLyricSource);
  const verbatim = useSyncExternalStore(
    subscribeLyricAppearance,
    readVerbatimLyrics,
    readVerbatimLyrics,
  );
  const oldSchool = useSyncExternalStore(
    subscribeLyricAppearance,
    readOldSchoolLyrics,
    readOldSchoolLyrics,
  );
  const [visible, setVisible] = useState(false);
  const [autoHintVisible, setAutoHintVisible] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setSource(readLyricSource());
    }, []),
  );
  const options = [
    { id: 'netease', label: '网易云音乐' },
    { id: 'qqmusic', label: 'QQ 音乐' },
    { id: 'kugou', label: '酷狗音乐' },
    { id: 'auto', label: '自动 (选择最先返回的数据源)' },
  ] as const;

  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>歌词设置</Title></View>
      </View>
      <View style={styles.playbackSettingsContent}>
      <SettingsSectionTitle title="歌词显示" first />
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>显示逐字歌词</PaperText>
        <Switch
          accessibilityLabel="显示逐字歌词"
          value={verbatim}
          onValueChange={saveVerbatimLyrics}
        />
      </View>
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>恢复旧版歌词样式</PaperText>
        <Switch
          accessibilityLabel="恢复旧版歌词样式"
          value={oldSchool}
          onValueChange={saveOldSchoolLyrics}
        />
      </View>
      <SettingsSectionTitle title="歌词来源" />
      <View style={styles.playbackSettingsRow}>
        <PaperText style={styles.listText}>自动匹配的歌词源（不影响手动搜索）</PaperText>
        <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={
          <PaperIconButton icon="playlist-music" size={20} accessibilityLabel={`歌词源：${options.find(option => option.id === source)?.label ?? ''}`} onPress={() => setVisible(true)} />
        }>
          {options.map(option => <Menu.Item key={option.id} title={option.label} leadingIcon={source === option.id ? 'check' : undefined} onPress={() => {
            saveLyricSource(option.id);
            setSource(option.id);
            setVisible(false);

            if (option.id === 'auto') setAutoHintVisible(true);
          }} />)}
        </Menu>
      </View>
      </View>
      <Portal>
        <Snackbar visible={autoHintVisible} onDismiss={() => setAutoHintVisible(false)} duration={5000}>「自动」会选择最先返回的数据源，但不考虑匹配度，不保证结果一定是最好的。</Snackbar>
      </Portal>
    </Page>
  );
}

function DonationSettings({ navigation }: StackScreenProps<Routes, 'DonationSettings'>) {
  const [kind, setKind] = useState<'wechat' | 'alipay' | null>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const imageRef = useRef<ComponentRef<typeof View>>(null);
  const open = (value: 'wechat' | 'alipay') => { if (value !== kind) setReady(false); setMessage(''); setKind(value); };
  const save = async () => {
    if (!imageRef.current || !ready || saving) return;
    setSaving(true);
    setMessage('');
    let uri: string | undefined;
    try {
      uri = await captureRef(imageRef, { format: 'png', quality: 1, result: 'tmpfile' });
      await CameraRoll.save(uri, { type: 'photo' });
      setMessage('已保存到相册');
    } catch (cause) {
      setMessage(cause instanceof Error ? `保存失败：${cause.message}` : '保存失败，请检查相册权限');
    } finally {
      if (uri) { try { releaseCapture(uri); } catch { /* 临时文件由系统清理 */ } }
      setSaving(false);
    }
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>捐赠支持</Title></View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingVertical: 20, alignItems: 'center' }}>
        <PaperText variant="bodyMedium" style={{ textAlign: 'center', lineHeight: 24, opacity: 0.8 }}>如果觉得好用的话，欢迎给 Roitium 打赏！您的所有打赏都将用于让 Roitium 吃顿疯狂星期四或是买一部 GalGame！</PaperText>
      </View>
      {([['wechat', '微信支付'], ['alipay', '支付宝']] as const).map(([value, title]) => (
        <List.Item key={value} title={title} description="点击显示收款码" left={props => <List.Icon {...props} icon={value === 'wechat' ? 'wechat' : 'wallet'} />} right={props => <List.Icon {...props} icon="chevron-right" />} onPress={() => open(value)} />
      ))}
      <Portal>
        <Dialog visible={kind !== null} onDismiss={() => { if (!saving) setKind(null); }} dismissable={!saving}>
          <Dialog.Title>{kind === 'wechat' ? '微信支付' : '支付宝'}</Dialog.Title>
          <Dialog.Content>
            <View style={styles.playlistToolbar}>
              <PaperButton mode={kind === 'wechat' ? 'contained-tonal' : 'text'} onPress={() => open('wechat')}>微信支付</PaperButton>
              <PaperButton mode={kind === 'alipay' ? 'contained-tonal' : 'text'} onPress={() => open('alipay')}>支付宝</PaperButton>
            </View>
            {kind ? (
              <Pressable accessibilityRole="button" accessibilityLabel="长按保存收款码" onLongPress={() => void save()} delayLongPress={500} style={{ alignSelf: 'center' }}>
                <View ref={imageRef} collapsable={false} style={{ backgroundColor: '#fff' }}>
                  <Image key={kind} source={kind === 'wechat' ? require('../../../../github/BBPlayer/apps/mobile/assets/images/wechat.png') : require('../../../../github/BBPlayer/apps/mobile/assets/images/alipay.jpg')} style={{ width: 200, height: 200 }} resizeMode="contain" onLoad={() => setReady(true)} onError={() => { setReady(false); setMessage('收款码加载失败'); }} />
                </View>
              </Pressable>
            ) : null}
            <Text style={styles.body}>长按保存收款码</Text>
            {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
          </Dialog.Content>
          <Dialog.Actions><PaperButton disabled={saving} onPress={() => setKind(null)}>关闭</PaperButton></Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function AboutSettings({
  navigation,
}: StackScreenProps<Routes, 'AboutSettings'>) {
  const colors = usePaperTheme().colors;
  const [copied, setCopied] = useState('');
  const version = typeof __APP_DEFINE_VERSION__ === 'string' && __APP_DEFINE_VERSION__ !== 'undefined' ? __APP_DEFINE_VERSION__ : appConfig.version;
  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
      setCopied('');
    } catch {
      try { Clipboard.setString(url); setCopied('无法打开网页，链接已复制'); }
      catch { setCopied('无法打开或复制链接'); }
    }
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>关于 BBPlayer</Title></View>
      </View>
      <View style={[styles.aboutHero, { backgroundColor: colors.surfaceVariant }]}>
        <PaperText variant="headlineMedium">BBPlayer</PaperText>
        <PaperText variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>又一个 Bilibili 音乐播放器</PaperText>
        <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>小程序 v{version}</PaperText>
        <View style={styles.playlistToolbar}>
          <PaperButton icon="web" mode="contained" onPress={() => void openLink('https://bbplayer.roitium.com')}>官网</PaperButton>
          <PaperButton icon="github" mode="outlined" onPress={() => void openLink('https://github.com/bbplayer-app/BBPlayer')}>GitHub</PaperButton>
        </View>
      </View>
      <List.Item title="诊断 ID" description="小程序未启用诊断数据分享" left={props => <List.Icon {...props} icon="identifier" />} />
      <Divider />
      <List.Item title="项目主页" description="github.com/bbplayer-app/BBPlayer" left={props => <List.Icon {...props} icon="github" />} right={props => <List.Icon {...props} icon="open-in-new" />} onPress={() => void openLink('https://github.com/bbplayer-app/BBPlayer')} />
      <Divider />
      <List.Item title="官方网站" description="bbplayer.roitium.com" left={props => <List.Icon {...props} icon="web" />} right={props => <List.Icon {...props} icon="open-in-new" />} onPress={() => void openLink('https://bbplayer.roitium.com')} />
      <Divider />
      <List.Item title="第三方组件许可" description="应用使用的开源组件及其许可证" left={props => <List.Icon {...props} icon="license" />} right={props => <List.Icon {...props} icon="chevron-right" />} onPress={() => navigation.navigate('OpenSourceLicenses')} />
      {copied ? (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {copied}
        </Text>
      ) : null}
    </Page>
  );
}

function OpenSourceLicenses({ navigation }: StackScreenProps<Routes, 'OpenSourceLicenses'>) {
  const colors = usePaperTheme().colors;
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [limit, setLimit] = useState(40);
  const libraries = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    return keyword ? openSourceLibraries.filter(library => library.name.toLowerCase().includes(keyword) || library.id.toLowerCase().includes(keyword)) : openSourceLibraries;
  }, [query]);

  return (
    <Page maxWidth={MAX_WIDTH.content} onScroll={event => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 300)
        setLimit(current => Math.min(libraries.length, current + 40));
    }}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>第三方组件许可</Title></View>
      </View>
      <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant, marginBottom: 8 }}>包含小程序的 JavaScript 依赖；宿主提供的原生组件不在此清单中。</PaperText>
      <Searchbar placeholder="搜索组件" autoCorrect={false} autoCapitalize="none" value={query} onChangeText={value => { setQuery(value); setLimit(40); }} />
      {!libraries.length ? <Text style={styles.emptyText}>没有找到组件</Text> : null}
      {libraries.slice(0, limit).map(library => (
        <Pressable key={library.id} accessibilityRole="button" accessibilityState={{ expanded: expanded === library.id }} style={styles.licenseItem} onPress={() => setExpanded(current => current === library.id ? null : library.id)}>
            <PaperText variant="bodyLarge">{library.name}</PaperText>
            <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{[library.version, library.license].filter(Boolean).join(' · ')}</PaperText>
            {expanded === library.id && library.description ? <PaperText variant="bodyMedium" style={{ marginTop: 8 }}>{library.description}</PaperText> : null}
            {expanded === library.id ? <PaperText selectable variant="bodySmall" style={{ color: colors.onSurfaceVariant, marginTop: 12, fontFamily: 'monospace' }}>{library.content || '没有附带许可证全文'}</PaperText> : null}
        </Pressable>
      ))}
      {limit < libraries.length ? <Button label={`加载更多（${libraries.length - limit}）`} onPress={() => setLimit(value => value + 40)} /> : null}
    </Page>
  );
}

const tabPaths = {
  search:
    'M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.71.71l.27.28v.78l5 4.99L20.49 19l-4.99-5zm-5 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
  library:
    'M4 4h3v16H4zM8 4h3v16H8zM12 4h3v16h-3zm4.5 1 2.8-.8 4.1 14.7-2.8.8z',
  my: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5z',
};
function GlobalNowPlayingUI({ navigation, visible, isHome }: {
  navigation: ReturnType<typeof createNavigationContainerRef<Routes>>;
  visible: boolean;
  isHome: boolean;
}) {
  const playback = usePlayback();
  const pureWhite = usePureWhiteBackground();
  const configuration = useNowPlayingBarConfiguration();
  const { isTablet } = useResponsiveLayout();
  const cover = useBarCover(playback.video, playback.selected ?? undefined);
  const barStyle = useSyncExternalStore(
    subscribeNowPlayingBarStyle,
    readNowPlayingBarStyle,
    readNowPlayingBarStyle,
  );
  const miniQueue = useSyncExternalStore(subscribePlayerQueue, readPlayerQueueVisible, readPlayerQueueVisible);
  const [miniQueueClear, setMiniQueueClear] = useState(false);
  const [miniQueueSave, setMiniQueueSave] = useState<VideoResult[] | null>(null);
  const [queueMessage, setQueueMessage] = useState('');
  const displayedTracks = useMemo(() => playback.order.flatMap(index => {
    const track = playback.queue[index];
    return track ? [{ id: `${track.bvid}:${track.queueCid ?? track.cid ?? ''}`, title: track.title, artist: track.author, queueIndex: index }] : [];
  }), [playback.order, playback.queue]);
  const current = playback.queue[playback.queueIndex];
  const currentId = current ? `${current.bvid}:${current.queueCid ?? current.cid ?? ''}` : undefined;
  const latestPlayback = useRef(playback);
  useLayoutEffect(() => { latestPlayback.current = playback; }, [playback]);
  const returnFromEmptyPlayer = useCallback(() => {
    if (navigation.getCurrentRoute()?.name === 'Player' && navigation.canGoBack()) navigation.goBack();
  }, [navigation]);
  const playQueuedTrack = useCallback((index: number) => { latestPlayback.current.playQueueItem(index); }, []);
  const removeQueuedTrack = useCallback((index: number) => {
    if (latestPlayback.current.removeQueuedItem(index)) returnFromEmptyPlayer();
  }, [returnFromEmptyPlayer]);
  const moveQueuedTrack = useCallback((from: number, to: number) => latestPlayback.current.moveQueuedItem(from, to), []);
  const reverseQueue = useCallback(() => latestPlayback.current.reverseQueuedItems(), []);
  const saveQueue = useCallback(() => setMiniQueueSave(playback.queue.map(track => ({ ...track, cid: track.queueCid ?? track.cid }))), [playback.queue]);
  const askClearQueue = useCallback(() => setMiniQueueClear(true), []);

  const previousIndex = adjacentInOrder(playback.order, playback.queueIndex, -1, playback.repeatMode);
  const nextIndex = adjacentInOrder(playback.order, playback.queueIndex, 1, playback.repeatMode);
  const previous = previousIndex === null ? undefined : playback.queue[previousIndex];
  const next = nextIndex === null ? undefined : playback.queue[nextIndex];
  const switchTrack = (direction: -1 | 1) => {
    const target = adjacentInOrder(playback.order, playback.queueIndex, direction, playback.repeatMode);
    if (target === null) return;
    if (target === playback.queueIndex) playback.restartPlayback();
    else playback.playQueueItem(target);
  };
  return <>
    {visible && playback.video ? <SourceNowPlayingBar
      current={{ title: playback.video.title, author: playback.video.author, cover }}
      previous={previous && { title: previous.title, author: previous.author }}
      next={next && { title: next.title, author: next.author }}
      playing={!playback.showPlay} buffering={playback.loading || playback.buffering}
      position={playback.position} duration={playback.duration} speed={playback.speed}
      variant={barStyle} pureWhite={pureWhite} backgroundColor={configuration.backgroundColor}
      bottomTabBarHeight={isHome ? configuration.bottomTabBarHeight : 0}
      railWidth={isHome && isTablet ? NAVIGATION_RAIL_WIDTH : 0}
      onOpen={() => { if (playback.video) navigation.navigate('Player', { video: playback.video, preservePlayback: true }); }}
      onToggle={playback.togglePlayback}
      onQueue={() => { playback.setQueueError(''); openPlayerQueue(); }}
      onPrevious={() => switchTrack(-1)} onNext={() => switchTrack(1)}
    /> : null}
    <PlayerQueueSheet visible={miniQueue} pureWhite={pureWhite} tracks={displayedTracks} currentId={currentId} shuffle={playback.shuffle} error={playback.queueError}
      onDismiss={closePlayerQueue}
      onPlay={playQueuedTrack}
      onRemove={removeQueuedTrack}
      onMove={moveQueuedTrack} onReverse={reverseQueue}
      onSave={saveQueue}
      onClear={askClearQueue}
    />
    {miniQueueClear ? <Portal><SourceAlert title="清空播放队列" message="清空播放队列并停止播放？" confirmText="清空" cancelable
      onClose={() => setMiniQueueClear(false)} onConfirm={() => { playback.clearQueue(); returnFromEmptyPlayer(); }} /></Portal> : null}
    {miniQueueSave ? <SaveQueueDialog onClose={() => setMiniQueueSave(null)} onSave={name => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const tracks = newPlaylistTracks([], miniQueueSave);
      updatePlaylists(existingPlaylists => [...existingPlaylists, { id, title: name, tracks }]);
      setMiniQueueSave(null);
      setQueueMessage('保存队列到播放列表成功');
    }} /> : null}
    <Portal><Snackbar visible={!!queueMessage} onDismiss={() => setQueueMessage('')}>{queueMessage}</Snackbar></Portal>
  </>;
}

function HomeTabs(props: StackScreenProps<Routes, 'Search'>) {
  const pureWhite = usePureWhiteBackground();
  const activeSuit = useSyncExternalStore(subscribeInstalledSuits, readActiveSuit, readActiveSuit);
  const skinIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveSkinIndex, readActiveSkinIndex);
  const [suitIcons, setSuitIcons] = useState<SuitTabIcons>({});

  useEffect(() => {
    let active = true;
    setSuitIcons({});

    if (!activeSuit || pureWhite) return;
    void readSuitTabIcons(activeSuit, skinIndex).then(value => { if (active) setSuitIcons(value); });

    return () => { active = false; };
  }, [activeSuit, skinIndex, pureWhite]);

  const [initialTab] = useState<'search' | 'library'>(() =>
    readStartupScreen() === 'library' ? 'library' : 'search',
  );
  const [tab, setTab] = useState<'search' | 'library' | 'my'>(initialTab);
  const [visited, setVisited] = useState({
    library: initialTab === 'library',
    my: false,
  });
  const [contentSize, setContentSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const { isTablet } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const [bottomTabBarHeight, setBottomTabBarHeight] = useState(0);
  useNowPlayingBar(undefined, bottomTabBarHeight);
  const tabs = [
    { id: 'search', label: '搜索' },
    { id: 'library', label: '音乐库' },
    { id: 'my', label: '我的' },
  ] as const;
  const bar = (
    <View
      onLayout={event => setBottomTabBarHeight(isTablet ? 0 : event.nativeEvent.layout.height)}
      style={[
        isTablet ? styles.rail : styles.tabBar,
        pureWhite && { backgroundColor: '#fff' },
        isTablet
          ? { width: NAVIGATION_RAIL_WIDTH, paddingTop: insets.top + 12 }
          : { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      {tabs.map(entry => (
        <Pressable
          key={entry.id}
          accessibilityRole="tab"
          accessibilityLabel={entry.label}
          accessibilityState={{ selected: tab === entry.id }}
          style={[styles.tabButton, isTablet && { flex: 0, minHeight: 72 }]}
          onPress={() => {
            setTab(entry.id);
            if (entry.id !== 'search')
              setVisited(current => ({ ...current, [entry.id]: true }));
          }}
        >
          <View
            style={[styles.tabIcon, tab === entry.id && !suitIcons[entry.id]?.selected && styles.tabIconSelected]}
          >
            {(tab === entry.id ? suitIcons[entry.id]?.selected : suitIcons[entry.id]?.normal) && !pureWhite ? <Image source={{ uri: tab === entry.id ? suitIcons[entry.id]?.selected : suitIcons[entry.id]?.normal }} style={{ width: 24, height: 24 }} resizeMode="contain" /> : <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path
                d={tabPaths[entry.id]}
                fill={tab === entry.id ? '#4f3760' : '#665c68'}
              />
            </Svg>}
          </View>
          <Text
            style={[
              styles.tabLabel,
              tab === entry.id && styles.tabLabelSelected,
            ]}
          >
            {entry.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <View style={[styles.root, isTablet && { flexDirection: 'row' }]}>
      {isTablet ? bar : null}
      <View
        style={styles.root}
        onLayout={event => {
          const { width, height } = event.nativeEvent.layout;
          setContentSize(previous =>
            previous?.width === width && previous.height === height
              ? previous
              : { width, height },
          );
        }}
      >
        <ResponsiveLayoutContext.Provider value={contentSize}>
          <View style={[styles.root, tab !== 'search' && { display: 'none' }]}>
            <Search {...props} />
          </View>
          {visited.library ? (
            <View
              style={[styles.root, tab !== 'library' && { display: 'none' }]}
            >
              <LibraryHome navigation={props.navigation} />
            </View>
          ) : null}
          {visited.my ? (
            <View style={[styles.root, tab !== 'my' && { display: 'none' }]}>
              <MyHome navigation={props.navigation} />
            </View>
          ) : null}
          {!isTablet ? bar : null}
        </ResponsiveLayoutContext.Provider>
      </View>
    </View>
  );
}

function Uploader({ navigation, route }: StackScreenProps<Routes, 'Uploader'>) {
  const { user } = route.params;
  const playback = usePlayback();
  const [input, setInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [more, setMore] = useState(false);
  const [count, setCount] = useState(user.videos ?? 0);
  const [relationPending, setRelationPending] = useState(false);
  const [menuVideo, setMenuVideo] = useState<string | null>(null);
  const [addingVideos, setAddingVideos] = useState<VideoResult[] | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [relationLoading, setRelationLoading] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const pageInFlight = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [profile, setProfile] = useState<{
    name: string;
    face: string;
    sign: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    setProfile(undefined);
    getUploaderInfo(user.mid, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setProfile(data);
      })
      .catch(() => {
        // 部分空间需要登录或受到风控限制，仍可尝试加载投稿。
      });
    return () => controller.abort();
  }, [user.mid]);
  const [relation, setRelation] = useState<number>();
  const [relationError, setRelationError] = useState('');
  const relationBusy = useRef(false);
  useEffect(() => {
    if (!readBilibiliCookie()) {
      setRelationLoading(false);

      return;
    }
    const controller = new AbortController();
    getUserRelation(user.mid, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setRelation(data.attribute);
          setRelationError('');
        }
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setRelationError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setRelationLoading(false);
      });
    return () => controller.abort();
  }, [user.mid, refreshVersion]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getUploaderVideos(user.mid, keyword, page, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setVideos(previous =>
          page === 1 ? result.videos : [...previous, ...result.videos.filter(video => !previous.some(item => item.bvid === video.bvid))],
        );
        setMore(result.hasMore);
        setCount(result.count);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          pageInFlight.current = false;
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [user.mid, keyword, page, retry]);

  useEffect(() => {
    if (refreshing && !loading && !relationLoading) setRefreshing(false);
  }, [refreshing, loading, relationLoading]);

  function search() {
    setVideos([]);
    setMore(false);
    setSelectMode(false);
    setSelected(new Set());
    setPage(1);
    setKeyword(input.trim());
    setRetry(value => value + 1);
  }

  function refresh() {
    if (refreshing) return;

    setRefreshing(true);
    setLoading(true);
    setRelationLoading(true);
    pageInFlight.current = true;
    setPage(1);
    setRetry(value => value + 1);
    setRefreshVersion(value => value + 1);
  }

  function loadMore() {
    if (!more || loading || refreshing || error || pageInFlight.current) return;

    pageInFlight.current = true;
    setPage(value => value + 1);
  }

  function toggle(bvid: string) {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(bvid)) next.delete(bvid);
      else next.add(bvid);

      return next;
    });
  }

  const name = profile?.name ?? user.uname;
  const avatar = profile?.face ?? user.upic;
  return (
    <Page
      maxWidth={MAX_WIDTH.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;

        if (contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.3) loadMore();
      }}
    >
      <Title>{name}</Title>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text numberOfLines={1} style={styles.playlistToolbarTitle}>
          {name}
        </Text>
      </View>
      <View style={styles.playlistHero}>
        {avatar ? (
          <Image
            source={{
              uri: avatar.startsWith('//') ? `https:${avatar}` : avatar,
              headers: mediaHeaders,
            }}
            style={styles.playlistCover}
          />
        ) : (
          <Image
            source={require('./features/search/bilibili-default-avatar.jpg')}
            style={styles.playlistCover}
          />
        )}
        <View style={styles.listText}>
          <Text style={styles.playlistTitle}>{name}</Text>
          <Text style={styles.body}>{count} 首歌曲</Text>
          {user.fans !== undefined ? (
            <Text style={styles.body}>{user.fans} 粉丝</Text>
          ) : null}
        </View>
      </View>
      {relation !== undefined && relation !== 128 ? (
        <View style={styles.playlistActions}>
          <PaperButton
            mode="contained"
            loading={relationPending}
            disabled={relationPending}
            onPress={() => {
              if (relationBusy.current) return;
              relationBusy.current = true;
              setRelationPending(true);
              setRelationError('');
              const following = relation !== 2 && relation !== 6;
              setUserFollowing(user.mid, following)
                .then(() => setRelation(following ? 2 : 0))
                .catch((cause: Error) => setRelationError(cause.message))
                .finally(() => {
                  relationBusy.current = false;
                  setRelationPending(false);
                });
            }}
          >
            {relation === 2 || relation === 6 ? '取消关注' : '关注 UP 主'}
          </PaperButton>
        </View>
      ) : null}
      {relation === 128 ? <Text style={styles.body}>已拉黑</Text> : null}
      {relationError ? (
        <Text accessibilityRole="alert">{relationError}</Text>
      ) : null}
      {profile?.sign ? <Text style={styles.body}>{profile.sign}</Text> : null}
      <Searchbar
        style={styles.searchBar}
        value={input}
        onChangeText={setInput}
        placeholder="搜索歌曲"
        accessibilityLabel="搜索投稿"
        onSubmitEditing={search}
        onIconPress={search}
      />
      <Text style={styles.sectionTitle}>投稿</Text>
      {selectMode ? <View style={styles.playlistSelectionActions}>
        <PaperButton onPress={() => { setSelectMode(false); setSelected(new Set()); }}>取消</PaperButton>
        <PaperButton onPress={() => setSelected(new Set(videos.map(video => video.bvid)))}>全选</PaperButton>
        <PaperButton disabled={!selected.size} onPress={() => setAddingVideos(videos.filter(video => selected.has(video.bvid)))}>添加 {selected.size} 首</PaperButton>
      </View> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      {videos.map((video, index) => (
        <View key={`${video.bvid}:${index}`} style={styles.searchResultRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selected.has(video.bvid) }}
            style={styles.playlistTrackPress}
            onPress={() => {
              if (selectMode) toggle(video.bvid);
              else playback.playAddedTrack(video);
            }}
            onLongPress={() => { if (!selectMode) { setSelectMode(true); setSelected(new Set([video.bvid])); } }}
          >
            <Text style={styles.searchResultIndex}>{selectMode ? (selected.has(video.bvid) ? '☑' : '□') : index + 1}</Text>
            {video.pic ? (
              <Image
                source={{
                  uri: video.pic.startsWith('//')
                    ? `https:${video.pic}`
                    : video.pic,
                  headers: mediaHeaders,
                }}
                style={styles.listArtwork}
              />
            ) : (
              <View style={styles.listArtwork}>
                <Text style={styles.artworkSymbol}>♫</Text>
              </View>
            )}
            <View style={styles.listText}>
              <Text numberOfLines={2} style={styles.label}>
                {video.title}
              </Text>
              <Text style={styles.body}>
                {video.author || name}
                {video.duration ? ` · ${video.duration}` : ''}
              </Text>
            </View>
          </Pressable>
          {!selectMode ? <Menu
            visible={menuVideo === `${video.bvid}:${index}`}
            onDismiss={() => setMenuVideo(null)}
            anchor={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${video.title}的操作`}
                style={styles.playerIconButton}
                onPress={() => setMenuVideo(`${video.bvid}:${index}`)}
              >
                <Text style={styles.playerIcon}>⋮</Text>
              </Pressable>
            }
          >
            <Menu.Item title="下一首播放" onPress={() => {
              setMenuVideo(null);
              if (MULTIPAGE_VIDEO_KEYWORDS.some(keyword => video.title.includes(keyword))) navigation.navigate('MultiPage', { video });
              else if (playback.queueNext(video)) setMessage('已添加到下一首播放');
              else navigation.navigate('Player', { video });
            }} />
            <Menu.Item
              title="查看详细信息"
              onPress={() => {
                setMenuVideo(null);
                navigation.navigate('MultiPage', { video });
              }}
            />
            <Menu.Item
              title="添加到歌单"
              onPress={() => {
                setMenuVideo(null);
                setAddingVideos([video]);
              }}
            />
          </Menu> : null}
        </View>
      ))}
      {loading ? <ActivityIndicator accessibilityLabel="加载投稿中" /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.body}>
            {error}
          </Text>
          <PaperButton onPress={() => setRetry(value => value + 1)}>
            重试
          </PaperButton>
        </>
      ) : null}
      {!loading && !error && !videos.length ? (
        <Text style={styles.emptyText}>暂无投稿</Text>
      ) : null}
      {more && !loading && !error ? (
        <PaperButton onPress={loadMore}>
          加载更多
        </PaperButton>
      ) : null}
      <PlaylistPicker
        visible={addingVideos !== null}
        batch={selectMode}
        videos={addingVideos ?? []}
        onClose={completed => { setAddingVideos(null); if (completed) { setSelectMode(false); setSelected(new Set()); } }}
      />
    </Page>
  );
}

/** 评论正文和回复预览使用同一套表情及文字渲染。 */
function CommentMessage({ content, preview = false }: { content: Comment['content']; preview?: boolean }) {
  return (
    <View style={[styles.commentMessage, preview && { marginTop: 0, flexShrink: 1 }]}>
      {splitCommentMessage(content.message, content.emote).map((segment, index) =>
        segment.emote ? (
          <Image
            key={index}
            source={{ uri: segment.emote.url, headers: mediaHeaders }}
            accessibilityLabel={segment.text}
            resizeMode="contain"
            style={{
              width: segment.emote.meta?.size === 2 ? 48 : 24,
              height: segment.emote.meta?.size === 2 ? 48 : 24,
            }}
          />
        ) : (
          <Text key={index} selectable style={preview ? styles.body : styles.commentText}>
            {segment.text}
          </Text>
        ),
      )}
    </View>
  );
}

function Comments({ navigation, route }: StackScreenProps<Routes, 'Comments'>) {
  return <CommentsContent navigation={navigation} bvid={route.params.bvid} root={route.params.root} />;
}

function CommentsContent({ navigation, bvid, root, embedded = false, onBack, onClose, onOpenReply }: {
  navigation: Pick<StackScreenProps<Routes, 'Comments'>['navigation'], 'navigate' | 'push' | 'goBack'>;
  bvid: string;
  root?: number;
  embedded?: boolean;
  onBack?: () => void;
  onClose?: () => void;
  onOpenReply?: (id: number) => void;
}) {
  const [items, setItems] = useState<Comment[]>([]);
  const [parent, setParent] = useState<Comment>();
  const [cursor, setCursor] = useState(root ? 1 : 0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [likeError, setLikeError] = useState('');
  const pendingLikes = useRef(new Set<number>());
  const pageInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const request = root
      ? getCommentReplies(bvid, root, cursor, controller.signal).then(data => ({
          items: data.replies ?? [],
          parent: data.root,
          next: data.page.num + 1,
          more: data.page.num * data.page.size < data.page.count,
        }))
      : getComments(bvid, cursor, controller.signal).then(data => ({
          items: data.replies ?? [],
          parent: undefined,
          next: data.cursor.next,
          more: !data.cursor.is_end,
        }));
    request
      .then(data => {
        if (controller.signal.aborted) return;
        setItems(previous =>
          cursor === (root ? 1 : 0) ? data.items : [...previous, ...data.items],
        );
        setParent(data.parent);
        setMore(data.more);
        nextCursor.current = data.next;
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          pageInFlight.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [bvid, root, cursor, retry]);

  const nextCursor = useRef(0);
  const refreshComments = () => {
    if (refreshing) return;

    setRefreshing(true);
    setCursor(root ? 1 : 0);
    setRetry(value => value + 1);
  };

  const loadMoreComments = () => {
    if (!more || loading || refreshing || error || pageInFlight.current || nextCursor.current === cursor) return;

    pageInFlight.current = true;
    setCursor(nextCursor.current);
  };

  function comment(item: Comment) {
    const liked = item.action === 1;

    const openReplies = () => {
      if (!root && item.rcount > 0) {
        if (onOpenReply) onOpenReply(item.rpid);
        else navigation.push('Comments', { bvid, root: item.rpid });
      }
    };

    const like = () => {
      if (pendingLikes.current.has(item.rpid)) return;

      pendingLikes.current.add(item.rpid);
      setLikeError('');
      const from = liked ? 1 : 0;
      const to = liked ? 0 : 1;

      const apply = (oldAction: 0 | 1, newAction: 0 | 1) => {
        const update = (entry: Comment) => updateCommentLike(entry, item.rpid, oldAction, newAction);
        setItems(previous => previous.map(update));
        setParent(previous => (previous ? update(previous) : previous));
      };

      const rollback = (entry: Comment) => rollbackCommentLike(entry, item, from, to);

      apply(from, to);
      likeComment(bvid, item.rpid, to)
        .catch((cause: Error) => {
          setItems(previous => previous.map(rollback));
          setParent(previous => (previous ? rollback(previous) : previous));
          setLikeError(cause.message);
        })
        .finally(() => {
          pendingLikes.current.delete(item.rpid);
        });
    };

    return (
      <View key={String(item.rpid)} style={styles.commentRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`查看 ${item.member.uname} 的空间`}
          onPress={() =>
            navigation.navigate('Uploader', {
              user: { mid: item.mid, uname: item.member.uname },
            })
          }
        >
          {item.member.avatar ? (
            <Image
              source={{ uri: item.member.avatar, headers: mediaHeaders }}
              style={styles.commentAvatar}
            />
          ) : (
            <Image
              source={require('./features/search/bilibili-default-avatar.jpg')}
              style={styles.commentAvatar}
            />
          )}
        </Pressable>
        <View style={styles.listText}>
          <View style={styles.commentHeader}>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('Uploader', {
                  user: { mid: item.mid, uname: item.member.uname },
                })
              }
            >
              <Text numberOfLines={1} style={styles.commentName}>
                {item.member.uname}
              </Text>
            </Pressable>
            {item.ctime ? (
              <Text style={styles.commentMeta}>
                {dayjs(item.ctime * 1000)
                  .locale('zh-cn')
                  .fromNow()}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={!!root || item.rcount <= 0}
            onPress={openReplies}
          >
            <CommentMessage content={item.content} />
          </Pressable>
          {item.content.pictures?.length ? (
            <View style={styles.commentPictures}>
              {item.content.pictures.map((picture, index) => (
                <Pressable
                  key={index}
                  accessibilityRole="button"
                  accessibilityLabel={`查看图片 ${index + 1}`}
                  onPress={() =>
                    navigation.navigate('CommentImages', {
                      urls: item.content.pictures!.map(entry => entry.img_src),
                      index,
                    })
                  }
                >
                  <Image
                    source={{ uri: picture.img_src, headers: mediaHeaders }}
                    resizeMode="cover"
                    style={styles.commentPicture}
                  />
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.commentActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={liked ? '取消点赞' : '点赞'}
              onPress={like}
            >
              <Text style={liked ? styles.commentLiked : styles.commentMeta}>
                赞 {item.like > 0 ? item.like : ''}
              </Text>
            </Pressable>
            {!root && item.rcount > 0 ? (
              <Pressable accessibilityRole="button" onPress={openReplies}>
                <Text style={styles.commentMeta}>▤ {item.rcount}</Text>
              </Pressable>
            ) : null}
          </View>
          {item.replies?.length && !root ? (
            <Pressable
              accessibilityRole="button"
              style={styles.commentReplies}
              onPress={openReplies}
            >
              {item.replies.slice(0, 3).map(reply => (
                <View key={String(reply.rpid)} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  <Text style={styles.commentName}>{reply.member.uname}：</Text>
                  <CommentMessage content={reply.content} preview />
                </View>
              ))}
              {item.rcount > 3 ? (
                <Text style={styles.playerActionText}>
                  查看全部 {item.rcount} 条回复
                </Text>
              ) : null}
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }
  const body = <>
      {likeError ? <Text accessibilityRole="alert">{likeError}</Text> : null}
      {parent ? comment(parent) : null}
      {items.map(comment)}
      {loading ? <ActivityIndicator accessibilityLabel="加载评论中" /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.body}>
            {error}
          </Text>
          <Button label="重试" onPress={() => setRetry(value => value + 1)} />
        </>
      ) : null}
      {!loading && !error && !items.length ? (
        <Text style={styles.body}>{root ? '暂无回复' : '暂无评论'}</Text>
      ) : null}
      {more && !loading && !error ? (
        <Button
          label="加载更多"
          onPress={loadMoreComments}
        />
      ) : null}
  </>;
  const handleScroll: ScrollViewProps['onScroll'] = ({ nativeEvent }) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    if (contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.5) loadMoreComments();
  };
  if (embedded) return (
    <View style={{ flex: 1 }}>
      <View style={styles.playerCommentsHeader}>
        {root ? <PaperIconButton icon="arrow-left" accessibilityLabel="返回评论" onPress={onBack} /> : null}
        <PaperText variant="titleMedium" style={{ flex: 1, marginLeft: root ? 0 : 16 }}>{root ? '评论回复' : '评论'}</PaperText>
        <PaperIconButton icon="close" accessibilityLabel="关闭评论" onPress={onClose ?? onBack} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 8 }} scrollEventThrottle={16} onScroll={handleScroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshComments} />}>
        {body}
      </ScrollView>
    </View>
  );
  return (
    <Page maxWidth={MAX_WIDTH.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshComments} />} onScroll={handleScroll}>
      <Title>{root ? '评论回复' : '评论区'}</Title>
      <View style={styles.playlistToolbar}>
        <Pressable accessibilityRole="button" accessibilityLabel="返回" style={styles.playerIconButton} onPress={() => navigation.goBack()}><Text style={styles.playerIcon}>‹</Text></Pressable>
        <Text style={styles.playlistToolbarTitle}>{root ? '评论回复' : '评论区'}</Text>
      </View>
      {body}
    </Page>
  );
}

/** 图片在页面内缩放和平移，切换图片或窗口尺寸时重置手势状态。 */
function ZoomableCommentImage({
  uri,
  width,
  height,
}: {
  uri: string;
  width: number;
  height: number;
}) {
  const scale = useSharedValue(1);
  const baseScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const baseX = useSharedValue(0);
  const baseY = useSharedValue(0);
  const pinch = usePinchGesture({
    onActivate: () => {
      baseScale.value = scale.value;
    },
    onUpdate: event => {
      scale.value = Math.max(1, Math.min(4, baseScale.value * event.scale));
    },
    onDeactivate: () => {
      const maxX = (width * (scale.value - 1)) / 2;
      const maxY = (height * (scale.value - 1)) / 2;
      x.value = withTiming(Math.max(-maxX, Math.min(maxX, x.value)));
      y.value = withTiming(Math.max(-maxY, Math.min(maxY, y.value)));
    },
  });
  const pan = usePanGesture({
    onActivate: () => {
      baseX.value = x.value;
      baseY.value = y.value;
    },
    onUpdate: event => {
      const maxX = (width * (scale.value - 1)) / 2;
      const maxY = (height * (scale.value - 1)) / 2;
      x.value = Math.max(
        -maxX,
        Math.min(maxX, baseX.value + event.translationX),
      );
      y.value = Math.max(
        -maxY,
        Math.min(maxY, baseY.value + event.translationY),
      );
    },
  });
  const gesture = useSimultaneousGestures(pinch, pan);
  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
    ],
  }));
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height, overflow: 'hidden' }}>
        <Animated.Image
          source={{ uri }}
          resizeMode="contain"
          style={[{ width, height }, imageStyle]}
        />
      </View>
    </GestureDetector>
  );
}

function CommentImages({
  navigation,
  route,
}: StackScreenProps<Routes, 'CommentImages'>) {
  const [index, setIndex] = useState(route.params.index);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const imageWidth = Math.max(1, width - insets.left - insets.right - 32);
  const imageHeight = Math.max(200, height * 0.65);
  return (
    <Page>
      <Title>
        图片 {index + 1} / {route.params.urls.length}
      </Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      <ZoomableCommentImage
        key={`${index}:${imageWidth}:${imageHeight}`}
        uri={route.params.urls[index]}
        width={imageWidth}
        height={imageHeight}
      />
      {index > 0 ? (
        <Button label="上一张" onPress={() => setIndex(value => value - 1)} />
      ) : null}
      {index + 1 < route.params.urls.length ? (
        <Button label="下一张" onPress={() => setIndex(value => value + 1)} />
      ) : null}
    </Page>
  );
}

function PhoneLogin({ navigation }: StackScreenProps<Routes, 'PhoneLogin'>) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'captcha' | 'code'>('phone');
  const [captcha, setCaptcha] = useState<{
    token: string;
    geetest: { gt: string; challenge: string };
  }>();
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const operation = useRef<AbortController | null>(null);
  const startingCookie = useRef(readBilibiliCookie());
  useEffect(() => () => operation.current?.abort(), []);
  const start = async () => {
    if (operation.current) return;
    if (!/^\d{5,15}$/.test(phone.trim())) {
      setError('请输入有效的手机号');
      return;
    }
    const controller = new AbortController();
    startingCookie.current = readBilibiliCookie();
    operation.current = controller;
    setBusy(true);
    setError('');
    try {
      const result = await phoneCaptcha(fetch, controller.signal);
      if (!controller.signal.aborted) {
        setCaptcha(result);
        setStep('captcha');
      }
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : '获取安全验证失败');
    } finally {
      if (operation.current === controller) operation.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  const onVerification = async (message: string) => {
    if (!captcha || operation.current) return;
    if (readBilibiliCookie() !== startingCookie.current) {
      setCaptcha(undefined);
      setStep('phone');
      setError('账号已改变，请重新获取验证码');
      return;
    }
    let verification: { challenge: string; validate: string; seccode: string };
    try {
      const data: unknown = JSON.parse(message);
      if (!data || typeof data !== 'object') return;
      const record = data as Record<string, unknown>;
      if (
        !['challenge', 'validate', 'seccode'].every(
          field =>
            typeof record[field] === 'string' &&
            (record[field] as string).length > 0 &&
            (record[field] as string).length < 2048,
        )
      )
        return;
      verification = {
        challenge: String(record.challenge),
        validate: String(record.validate),
        seccode: String(record.seccode),
      };
    } catch {
      return;
    }
    const controller = new AbortController();
    operation.current = controller;
    setBusy(true);
    setError('');
    try {
      const result = await sendPhoneCode(
        fetch,
        phone.trim(),
        captcha.token,
        verification,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setKey(result);
        setCaptcha(undefined);
        setStep('code');
      }
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : '发送短信失败');
        setStep('phone');
        setCaptcha(undefined);
      }
    } finally {
      if (operation.current === controller) operation.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  const login = async () => {
    if (operation.current) return;
    if (readBilibiliCookie() !== startingCookie.current) {
      setKey('');
      setCode('');
      setStep('phone');
      setError('账号已改变，请重新获取验证码');
      return;
    }
    if (!/^\d{4,8}$/.test(code.trim())) {
      setError('请输入有效的短信验证码');
      return;
    }
    const controller = new AbortController();
    operation.current = controller;
    setBusy(true);
    setError('');
    try {
      const cookie = await loginPhoneCode(
        fetch,
        phone.trim(),
        code.trim(),
        key,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        if (readBilibiliCookie() !== startingCookie.current) {
          setKey('');
          setCode('');
          setStep('phone');
          setError('账号已改变，请重新获取验证码');
          return;
        }
        writeBilibiliCookie(cookie);
        setApiCookie(cookie);
        navigation.goBack();
      }
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : '登录失败');
    } finally {
      if (operation.current === controller) operation.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => {
          operation.current?.abort();
          operation.current = null;
          setBusy(false);
          setError('');
          if (step === 'captcha') {
            setCaptcha(undefined);
            setStep('phone');
          } else if (step === 'code') {
            setKey('');
            setCode('');
            setStep('phone');
          } else navigation.goBack();
        }} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>手机号登录 Bilibili</Title></View>
      </View>
      {step === 'captcha' && captcha ? (
        <View style={{ height: 380 }}>
          <WebView
            originWhitelist={['*']}
            setSupportMultipleWindows={false}
            onShouldStartLoadWithRequest={request =>
              allowCaptchaNavigation(request.url, request.isTopFrame !== false)
            }
            source={{
              html: geetestHtml(captcha.geetest.gt, captcha.geetest.challenge),
              baseUrl: 'https://www.bilibili.com/',
            }}
            onMessage={event => {
              const url = event.nativeEvent.url;
              if (url !== 'https://www.bilibili.com/' && url !== 'about:blank')
                return;
              void onVerification(event.nativeEvent.data);
            }}
            onError={() => setError('安全验证加载失败，请返回重试')}
          />
        </View>
      ) : (
        <View style={styles.accountForm}>
          <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <PaperIcon source={step === 'phone' ? 'television-play' : 'message-processing-outline'} size={56} color={step === 'phone' ? '#fb7299' : undefined} />
            <PaperText variant="headlineLarge">{step === 'phone' ? '手机号登录' : '输入验证码'}</PaperText>
            <PaperText variant="bodyLarge">{step === 'phone' ? '未注册的手机号验证后将自动创建账号' : `验证码已发送至 +86 ${phone}`}</PaperText>
            {step === 'code' ? <PaperButton disabled={busy} onPress={() => { setKey(''); setCode(''); setError(''); setStep('phone'); }}>修改手机号</PaperButton> : null}
          </View>
          {step === 'phone' ? (
            <PaperTextInput mode="outlined" label="请输入手机号"
              accessibilityLabel="手机号"
              value={phone}
              onChangeText={value => { setPhone(value); setError(''); }}
              keyboardType="phone-pad"
              autoComplete="tel"
              placeholder="手机号"
            />
          ) : (
            <PaperTextInput mode="outlined" label="短信验证码"
              accessibilityLabel="短信验证码"
              value={code}
              onChangeText={value => { setCode(value); setError(''); }}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              placeholder="短信验证码"
            />
          )}
          <PaperButton
            mode="contained"
            disabled={busy}
            loading={busy}
            onPress={() => {
              void (step === 'phone' ? start() : login());
            }}
          >
            {step === 'phone' ? '获取验证码' : '登录'}
          </PaperButton>
        </View>
      )}
      {busy && step === 'captcha' ? (
        <ActivityIndicator accessibilityLabel="正在发送验证码" />
      ) : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
    </Page>
  );
}

function Account({ navigation, route }: StackScreenProps<Routes, 'Account'>) {
  const accountCookie = useSyncExternalStore(subscribeBilibiliCookie, readBilibiliCookie, readBilibiliCookie);
  const loggedIn = !!accountCookie;
  const [sendHistory, setSendHistory] = useState(readSendPlayHistory);
  const [qrScreen, setQrScreen] = useState(() => !!route.params?.openQr);
  const directQrEntry = useRef(!!route.params?.openQr);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [cookieDialog, setCookieDialog] = useState(false);
  const [cookieDraft, setCookieDraft] = useState('');
  const [cookieError, setCookieError] = useState('');
  const [accountRefresh, setAccountRefresh] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setSendHistory(readSendPlayHistory());
      setAccountRefresh(value => value + 1);
    }, []),
  );
  const [account, setAccount] = useState<{
    isLogin: boolean;
    mid: number;
    uname: string;
    face?: string;
  }>();
  const [accountError, setAccountError] = useState('');
  useEffect(() => {
    if (!loggedIn) {
      setAccount(undefined);
      return;
    }
    const controller = new AbortController();
    setAccount(undefined);
    setAccountError('');
    getAccount(controller.signal)
      .then(data => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) setAccount(data);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) setAccountError(error.message);
      });
    return () => controller.abort();
  }, [accountCookie, loggedIn, accountRefresh]);
  const [active, setActive] = useState(() => !!route.params?.openQr);
  const [qrLinkNotice, setQrLinkNotice] = useState('');
  const saveQrCookie = useCallback((cookie: string) => {
    writeBilibiliCookie(cookie);
    setApiCookie(cookie);
    setAccountRefresh(value => value + 1);
  }, []);
  const finishQr = useCallback(() => {
    setActive(false);
    if (directQrEntry.current) navigation.goBack();
    else setQrScreen(false);
  }, [navigation]);
  const qrLogin = useQrLogin({ enabled: qrScreen && active, readCookie: readBilibiliCookie, onAuthenticated: saveQrCookie, onFinish: finishQr });
  const openQr = () => {
    setQrScreen(true);
    setActive(true);
    setQrLinkNotice('');
    qrLogin.refresh();
  };
  const openCookie = () => {
    setCookieDraft(readBilibiliCookie());
    setCookieError('');
    setCookieDialog(true);
  };
  const saveCookie = () => {
    try {
      const cookie = normalizeCookie(cookieDraft);
      writeBilibiliCookie(cookie);
      setApiCookie(cookie);
      setAccount(undefined);
      setAccountError('');
      setAccountRefresh(value => value + 1);
      setCookieDraft('');
      setCookieDialog(false);
    } catch (error) {
      setCookieError(
        error instanceof Error ? error.message : 'Cookie 格式无效',
      );
    }
  };
  const avatar = account?.face
    ? { uri: account.face, headers: mediaHeaders }
    : require('./features/search/bilibili-default-avatar.jpg');
  if (qrScreen) return <View style={{ flex: 1 }}>
    <QrCodeLoginScreen state={qrLogin.state} onBack={() => {
      setActive(false);
      if (directQrEntry.current) navigation.goBack();
      else setQrScreen(false);
    }} onRefresh={openQr} onOpenLink={() => {
      const url = qrLogin.state.qrcodeUrl;
      if (!url) return;
      void Linking.openURL(url).catch(() => {
        try { Clipboard.setString(url); setQrLinkNotice('无法调用浏览器打开网页，已将链接复制到剪贴板'); }
        catch { setQrLinkNotice('无法打开或复制登录链接'); }
      });
    }} />
    <Portal><Snackbar visible={!!(qrLinkNotice || qrLogin.notice)} onDismiss={() => { setQrLinkNotice(''); qrLogin.dismissNotice(); }} duration={4000}>{qrLinkNotice || qrLogin.notice}</Snackbar></Portal>
  </View>;
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => {
            if (qrScreen) {
              setActive(false);
              if (directQrEntry.current) navigation.goBack();
              else setQrScreen(false);
            } else navigation.goBack();
          }}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>
          {qrScreen ? '扫码登录 Bilibili' : 'Bilibili 账号'}
        </Text>
      </View>
      {loggedIn ? (
        <>
          <Text style={styles.settingsSection}>资料</Text>
          <View style={styles.accountProfile}>
            <Image source={avatar} style={styles.accountAvatar} />
            <View style={styles.listText}>
              <Text style={styles.playlistTitle}>
                {account?.isLogin
                  ? account.uname
                  : account
                    ? '登录已失效'
                    : 'Bilibili 用户'}
              </Text>
              <Text style={styles.body}>
                {account?.mid ? `UID ${account.mid}` : '已保存登录信息'}
              </Text>
            </View>
          </View>
          {accountError ? (
            <Text accessibilityRole="alert">{accountError}</Text>
          ) : null}
          <Text style={styles.settingsSection}>隐私</Text>
          <View style={styles.settingsItem}>
            <View style={styles.listText}>
              <Text style={styles.label}>上报观看进度</Text>
              <Text style={styles.body}>
                播放 Bilibili 来源歌曲时同步观看记录
              </Text>
            </View>
            <Switch accessibilityLabel="上报观看进度" value={sendHistory} onValueChange={value => { saveSendPlayHistory(value); setSendHistory(value); }} />
          </View>
          <Text style={styles.settingsSection}>登录方式</Text>
          <Pressable
            accessibilityRole="button"
            style={styles.settingsItem}
            onPress={openQr}
          >
            <View style={styles.listText}>
              <Text style={styles.label}>重新扫码登录</Text>
              <Text style={styles.body}>适合在登录状态失效后重新授权</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <List.Item
            title="手机号登录"
            description="使用短信验证码登录 Bilibili"
            left={props => <List.Icon {...props} icon="cellphone-key" />}
            right={props => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => navigation.navigate('PhoneLogin')}
          />
          <Pressable
            accessibilityRole="button"
            style={styles.settingsItem}
            onPress={openCookie}
          >
            <View style={styles.listText}>
              <Text style={styles.label}>修改 Cookie</Text>
              <Text style={styles.body}>手动粘贴或清空 Bilibili Cookie</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          {account?.isLogin ? (
            <>
              <Pressable
                accessibilityRole="button"
                style={styles.settingsItem}
                onPress={() => navigation.navigate('Following')}
              >
                <Text style={styles.listText}>我的关注</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={styles.settingsItem}
                onPress={() => navigation.navigate('ToView')}
              >
                <Text style={styles.listText}>稍后再看</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={styles.settingsItem}
                onPress={() => navigation.navigate('Favorites')}
              >
                <Text style={styles.listText}>我的收藏夹</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            </>
          ) : null}
          <View style={styles.accountActions}>
            <PaperButton mode="outlined" onPress={() => setConfirmLogout(true)}>
              退出 Bilibili 账号
            </PaperButton>
          </View>
        </>
      ) : (
        <>
          <View style={styles.accountHero}>
            <Image
              source={require('./features/search/bilibili-default-avatar.jpg')}
              style={styles.accountAvatar}
            />
            <View style={styles.listText}>
              <Text style={styles.playlistTitle}>连接 Bilibili</Text>
              <Text style={styles.body}>
                登录后可以读取收藏夹、稍后再看、上传播放记录，并访问需要账号权限的内容。
              </Text>
            </View>
          </View>
          <Text style={styles.settingsSection}>登录方式</Text>
          <PaperButton mode="contained" onPress={openQr}>
            扫码登录
          </PaperButton>
          <PaperButton
            mode="outlined"
            onPress={() => navigation.navigate('PhoneLogin')}
          >
            短信验证码登录
          </PaperButton>
          <PaperButton mode="outlined" onPress={openCookie}>
            添加 Cookie
          </PaperButton>
        </>
      )}
      <Portal>
        <Dialog
          visible={cookieDialog}
          onDismiss={() => {
            setCookieDialog(false);
            setCookieDraft('');
          }}
        >
          <Dialog.Title>设置 Bilibili Cookie</Dialog.Title>
          <Dialog.Content>
            <TextInput
              accessibilityLabel="Cookie"
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              textAlignVertical="top"
              style={[styles.input, { minHeight: 120 }]}
              value={cookieDraft}
              onChangeText={text => {
                setCookieDraft(text);
                setCookieError('');
              }}
            />
            <Text style={styles.body}>
              请粘贴 Bilibili Cookie；留空可清除当前登录信息。
            </Text>
            {cookieError ? (
              <Text accessibilityRole="alert">{cookieError}</Text>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton
              onPress={() => {
                setCookieDialog(false);
                setCookieDraft('');
              }}
            >
              取消
            </PaperButton>
            <PaperButton onPress={saveCookie}>确定</PaperButton>
          </Dialog.Actions>
        </Dialog>
        <Dialog
          visible={confirmLogout}
          onDismiss={() => setConfirmLogout(false)}
        >
          <Dialog.Title>退出 Bilibili 账号？</Dialog.Title>
          <Dialog.Content>
            <Text>退出后收藏夹、稍后再看和播放记录上报等功能会暂停。</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setConfirmLogout(false)}>
              取消
            </PaperButton>
            <PaperButton
              onPress={() => {
                writeBilibiliCookie('');
                setApiCookie('');
                setAccount(undefined);
                setConfirmLogout(false);
              }}
            >
              确定
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function Following({ navigation }: StackScreenProps<Routes, 'Following'>) {
  const [input, setInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [group, setGroup] = useState(-20);
  const [groups, setGroups] = useState<FollowingGroup[]>([]);
  const [groupError, setGroupError] = useState('');
  const [groupLoading, setGroupLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [focusVersion, setFocusVersion] = useState(0);
  const [page, setPage] = useState(1);

  useFocusEffect(
    useCallback(() => {
      setPage(1);
      setFocusVersion(value => value + 1);
    }, []),
  );
  useEffect(() => {
    const controller = new AbortController();
    setGroupError('');

    if (!readBilibiliCookie()) {
      setGroupLoading(false);

      return () => controller.abort();
    }

    getFollowingGroups(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setGroups(result);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setGroupError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setGroupLoading(false);
      });

    return () => controller.abort();
  }, [focusVersion]);
  const [items, setItems] = useState<FollowingProfile[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [total, setTotal] = useState<number>();
  const pageInFlight = useRef(false);
  useEffect(() => {
    if (refreshing && !loading && !groupLoading) setRefreshing(false);
  }, [refreshing, loading, groupLoading]);
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = input.trim();
      if (next !== keyword) {
        setItems([]);
        setPage(1);
        setKeyword(next);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [input, keyword]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAccount(controller.signal)
      .then(account => {
        if (!account.isLogin) throw new Error('请先登录 B 站账号');
        if (!keyword && group !== -20) {
          return getFollowingGroupMembers(group, page, controller.signal).then(
            list => ({
              list,
              hasMore: list.length === 20,
            }),
          );
        }
        return getFollowings(
          account.mid,
          page,
          keyword,
          controller.signal,
        ).then(result => ({
          list: result.list ?? [],
          hasMore: !!result.list?.length && page * 50 < result.total,
          total: result.total,
        }));
      })
      .then(result => {
        if (controller.signal.aborted) return;
        const next = result.list;
        if (
          'total' in result &&
          typeof result.total === 'number' &&
          !keyword &&
          group === -20
        )
          setTotal(result.total);
        setItems(previous =>
          page === 1
            ? next
            : [
                ...previous,
                ...next.filter(
                  item => !previous.some(existing => existing.mid === item.mid),
                ),
              ],
        );
        setMore(result.hasMore);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          pageInFlight.current = false;
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [page, keyword, group, retry, focusVersion]);
  function search() {
    setItems([]);
    setPage(1);
    setKeyword(input.trim());
    setRetry(value => value + 1);
  }
  const loggedIn = !!readBilibiliCookie();

  const refreshFollowing = () => {
    if (!loggedIn || refreshing) return;

    setRefreshing(true);
    setLoading(true);
    setGroupLoading(true);
    setPage(1);
    setFocusVersion(value => value + 1);
  };

  const loadMoreFollowing = () => {
    if (!more || loading || refreshing || error || pageInFlight.current) return;

    pageInFlight.current = true;
    setPage(value => value + 1);
  };

  const changeGroup = (tag: number) => {
    setItems([]);
    setPage(1);
    setGroup(tag);
    if (tag === group) setRetry(value => value + 1);
  };
  return (
    <Page
      maxWidth={MAX_WIDTH.content}
      refreshControl={loggedIn ? <RefreshControl refreshing={refreshing} onRefresh={refreshFollowing} /> : undefined}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;

        if (contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.3) loadMoreFollowing();
      }}
    >
      <Title>我的关注</Title>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>我的关注</Text>
      </View>
      {loggedIn ? (
        <>
          <Searchbar
            style={styles.searchBar}
            accessibilityLabel="搜索关注"
            placeholder="搜索全部关注的 UP 主"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={search}
            onIconPress={search}
          />
          {!keyword && !input.trim() ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.followingGroups}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: group === -20 }}
                style={[
                  styles.followingChip,
                  group === -20 && styles.followingChipSelected,
                ]}
                onPress={() => changeGroup(-20)}
              >
                <Text style={styles.body}>
                  全部关注{total !== undefined ? ` · ${total}` : ''}
                </Text>
              </Pressable>
              {groups
                .filter(item => item.tagid !== -20)
                .map(item => (
                  <Pressable
                    key={item.tagid}
                    accessibilityRole="button"
                    accessibilityState={{ selected: group === item.tagid }}
                    style={[
                      styles.followingChip,
                      group === item.tagid && styles.followingChipSelected,
                    ]}
                    onPress={() => changeGroup(item.tagid)}
                  >
                    <Text style={styles.body}>
                      {item.name} · {item.count}
                    </Text>
                  </Pressable>
                ))}
            </ScrollView>
          ) : null}
          {groupError ? (
            <>
              <Text accessibilityRole="alert">{groupError}</Text>
              <PaperButton onPress={() => setFocusVersion(value => value + 1)}>
                分组加载失败，重试
              </PaperButton>
            </>
          ) : null}
          {items.map(item => (
            <Pressable
              key={item.mid}
              accessibilityRole="button"
              style={styles.followingRow}
              onPress={() =>
                navigation.navigate('Uploader', {
                  user: { mid: item.mid, uname: item.uname, upic: item.face },
                })
              }
            >
              {item.face ? (
                <Image
                  source={{
                    uri: item.face.startsWith('//')
                      ? `https:${item.face}`
                      : item.face,
                    headers: mediaHeaders,
                  }}
                  style={styles.followingAvatar}
                />
              ) : (
                <Image
                  source={require('./features/search/bilibili-default-avatar.jpg')}
                  style={styles.followingAvatar}
                />
              )}
              <View style={styles.listText}>
                <Text numberOfLines={1} style={styles.label}>
                  {item.uname}
                </Text>
                <Text numberOfLines={1} style={styles.body}>
                  {item.sign || '查看投稿'}
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
          {loading ? (
            <ActivityIndicator accessibilityLabel="加载关注中" />
          ) : null}
          {error ? (
            <>
              <Text accessibilityRole="alert" style={styles.body}>
                {error}
              </Text>
              <PaperButton onPress={() => setRetry(value => value + 1)}>
                重试
              </PaperButton>
            </>
          ) : null}
          {!loading && !error && !items.length ? (
            <Text style={styles.emptyText}>
              {keyword
                ? '没有找到匹配的 UP 主'
                : group === -20
                  ? '还没有关注 UP 主'
                  : '该分组暂无 UP 主'}
            </Text>
          ) : null}
          {more && !loading && !error ? (
            <PaperButton onPress={loadMoreFollowing}>
              加载更多
            </PaperButton>
          ) : null}
        </>
      ) : (
        <View style={styles.remoteLibraryEmpty}>
          <Text style={styles.body}>登录 Bilibili 账号后查看我的关注</Text>
          <PaperButton
            mode="contained"
            onPress={() => navigation.navigate('Account')}
          >
            登录
          </PaperButton>
        </View>
      )}
    </Page>
  );
}

function ToView({ navigation }: StackScreenProps<Routes, 'ToView'>) {
  type Item = Awaited<ReturnType<typeof getToView>>['list'][number];
  const playback = usePlayback();
  const { isCompact } = useResponsiveLayout();
  const dark = useColorScheme() === 'dark';
  const accountCookie = useSyncExternalStore(subscribeBilibiliCookie, readBilibiliCookie, readBilibiliCookie);
  const [displayedCookie, setDisplayedCookie] = useState(accountCookie);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState<number | 'all' | 'viewed'>();
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [menuItem, setMenuItem] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [adding, setAdding] = useState<VideoResult[] | null>(null);
  const [message, setMessage] = useState('');
  const mutation = useRef<symbol | null>(null);

  useEffect(() => {
    setItems([]);
    setPending(undefined);
    setMenu(false);
    setMenuItem(null);
    setSelectMode(false);
    setSelected(new Set());
    setAdding(null);
    setMessage('');
    setBusy(false);
    mutation.current = null;
    setDisplayedCookie(accountCookie);
  }, [accountCookie]);

  useEffect(() => {
    const controller = new AbortController();

    if (!accountCookie) {
      setLoading(false);
      setRefreshing(false);
      setError('');

      return () => controller.abort();
    }

    setLoading(true);
    setError('');
    getToView(controller.signal)
      .then(data => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) setItems(data.list ?? []);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [retry, accountCookie]);

  const playable = toViewQueue(items);
  const toggle = (bvid: string) => {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(bvid)) next.delete(bvid);
      else next.add(bvid);

      return next;
    });
  };

  if (!accountCookie || displayedCookie !== accountCookie) {
    return <Page><Title>稍后再看</Title><Button label="返回" onPress={() => navigation.goBack()} />{!accountCookie ? <Text>请先登录 B 站账号</Text> : <ActivityIndicator accessibilityLabel="加载稍后再看" />}</Page>;
  }

  return (
    <Page maxWidth={MAX_WIDTH.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { if (!refreshing) { setRefreshing(true); setRetry(value => value + 1); } }} />}>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>{selectMode ? `已选择 ${selected.size} 首` : '稍后再看'}</Text>
        <Menu
          visible={menu}
          onDismiss={() => setMenu(false)}
          anchor={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="稍后再看操作"
              style={styles.playerIconButton}
              onPress={() => setMenu(true)}
            >
              <Text style={styles.playerIcon}>⋮</Text>
            </Pressable>
          }
        >
          <Menu.Item
            title="清除所有已播放歌曲"
            onPress={() => {
              setMenu(false);
              setPending('viewed');
            }}
          />
          <Menu.Item
            title="清空列表"
            onPress={() => {
              setMenu(false);
              setPending('all');
            }}
          />
        </Menu>
      </View>
      <View style={styles.playlistHero}>
        <PlaylistLibraryArtwork list={{ id: '稍后再看', title: '稍后再看' }} size={isCompact ? 88 : 120} />
        <View style={styles.listText}>
          <PaperText variant="titleLarge">稍后再看</PaperText>
          <PaperText variant="bodyMedium">有 {items.length} 首待播放的歌曲</PaperText>
        </View>
      </View>
      <View style={styles.playlistActions}>
        <PaperButton
          mode="contained"
          icon="play"
          disabled={!playable.length}
          onPress={() => playback.playReplacementQueue(playable)}
        >
          播放全部
        </PaperButton>
      </View>
      <Divider />
      {selectMode ? <View style={styles.playlistSelectionActions}>
        <PaperButton onPress={() => { setSelectMode(false); setSelected(new Set()); }}>取消</PaperButton>
        <PaperButton onPress={() => setSelected(new Set(playable.map(video => video.bvid)))}>全选</PaperButton>
        <PaperButton onPress={() => setSelected(new Set(playable.filter(video => !selected.has(video.bvid)).map(video => video.bvid)))}>反选</PaperButton>
        <PaperButton disabled={!selected.size} onPress={() => setAdding(playable.filter(video => selected.has(video.bvid)))}>添加 {selected.size} 首</PaperButton>
      </View> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      {items.map((item, index) => {
        const video = playable.find(entry => entry.bvid === item.bvid);
        const isCurrent = !!video && playback.video?.bvid === video.bvid &&
          (video.cid === undefined || (playback.selectedVideo.current === video.bvid && playback.selected?.cid === video.cid));
        const isSelected = !!video && selected.has(video.bvid);
        const highlighted = (isCurrent && !selectMode) || isSelected;

        return (
          <View key={item.aid} style={[styles.searchResultRow, highlighted && { backgroundColor: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)' }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !video, selected: !!video && selected.has(video.bvid) }}
              disabled={!video}
              style={styles.playlistTrackPress}
              onPress={() => {
                if (video && selectMode) toggle(video.bvid);
                else if (video && !isCurrent) playback.playAddedTrack(video);
              }}
              onLongPress={() => { if (video && !selectMode) { setSelectMode(true); setSelected(new Set([video.bvid])); } }}
            >
              <Text style={styles.searchResultIndex}>{selectMode && video ? (selected.has(video.bvid) ? '☑' : '□') : index + 1}</Text>
              <PlaylistLibraryArtwork list={{ id: String(item.aid), title: item.title, coverUrl: item.pic }} size={48} />
              <View style={styles.listText}>
                <Text numberOfLines={2} style={styles.label}>
                  {item.title}
                </Text>
                <Text style={styles.body}>
                  {item.owner?.name ? `${item.owner.name} • ` : ''}
                  {item.duration ? formatLibraryDuration(item.duration) : ''}
                </Text>
              </View>
              <ProgressRing progressInSeconds={item.progress} durationInSeconds={item.duration} />
            </Pressable>
            {!selectMode ? <Menu
              visible={menuItem === item.aid}
              onDismiss={() => setMenuItem(null)}
              anchor={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}的操作`}
                  style={styles.playerIconButton}
                  onPress={() => setMenuItem(item.aid)}
                >
                  <Text style={styles.playerIcon}>⋮</Text>
                </Pressable>
              }
            >
              {video ? <Menu.Item title="下一首播放" onPress={() => {
                setMenuItem(null);
                if (playback.queueNext(video)) setMessage('已添加到下一首播放');
                else navigation.navigate('Player', { video, cid: video.cid });
              }} /> : null}
              {video ? <Menu.Item title="查看详细信息" onPress={() => { setMenuItem(null); navigation.navigate('MultiPage', { video }); }} /> : null}
              {video ? <Menu.Item title="添加到歌单" onPress={() => { setMenuItem(null); setAdding([video]); }} /> : null}
              {video?.mid ? <Menu.Item title="查看 UP 主作品" onPress={() => { setMenuItem(null); navigation.navigate('Uploader', { user: { mid: video.mid!, uname: video.author } }); }} /> : null}
              <Menu.Item
                title="移出稍后再看"
                onPress={() => {
                  setMenuItem(null);
                  setPending(item.aid);
                }}
              />
            </Menu> : null}
          </View>
        );
      })}
      {loading ? <ActivityIndicator accessibilityLabel="加载稍后再看" /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert">{error}</Text>
          <PaperButton onPress={() => setRetry(value => value + 1)}>
            重试加载
          </PaperButton>
        </>
      ) : null}
      {!loading && !error && !items.length ? (
        <Text style={styles.emptyText}>暂无稍后再看</Text>
      ) : null}
      <PlaylistPicker visible={adding !== null} batch={selectMode} videos={adding ?? []} onClose={completed => { setAdding(null); if (completed) { setSelectMode(false); setSelected(new Set()); } }} />
      <Portal>
        <Dialog
          visible={pending !== undefined}
          dismissable={!busy}
          onDismiss={() => setPending(undefined)}
        >
          <Dialog.Title>稍后再看</Dialog.Title>
          <Dialog.Content>
            <Text>
              {pending === 'all'
                ? '确定清空稍后再看吗？'
                : pending === 'viewed'
                  ? '确定移除已观看视频吗？'
                  : '确定移除此视频吗？'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton disabled={busy} onPress={() => setPending(undefined)}>
              取消
            </PaperButton>
            <PaperButton
              disabled={busy}
              loading={busy}
              onPress={() => {
                if (mutation.current || pending === undefined) return;
                const currentMutation = Symbol();
                const requestCookie = accountCookie;
                mutation.current = currentMutation;
                setBusy(true);
                setError('');

                const action =
                  pending === 'all' ? clearToView() : deleteToView(pending);

                action
                  .then(() => {
                    if (mutation.current !== currentMutation || readBilibiliCookie() !== requestCookie) return;
                    setPending(undefined);
                    setRetry(value => value + 1);
                  })
                  .catch((cause: Error) => { if (mutation.current === currentMutation && readBilibiliCookie() === requestCookie) setError(cause.message); })
                  .finally(() => {
                    if (mutation.current === currentMutation) {
                      mutation.current = null;
                      setBusy(false);
                    }
                  });
              }}
            >
              确定
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function Favorites({ navigation }: StackScreenProps<Routes, 'Favorites'>) {
  const [folders, setFolders] = useState<
    { id: number; title: string; media_count: number }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getAccount(controller.signal)
      .then(account => {
        if (!account.isLogin) throw new Error('请先登录 B 站账号');
        return getFavoriteFolders(account.mid, controller.signal);
      })
      .then(items => {
        if (!controller.signal.aborted) setFolders(items);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  return (
    <Page>
      <Title>我的收藏夹</Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      <TextInput
        style={styles.input}
        accessibilityLabel="收藏夹名称"
        placeholder="收藏夹名称"
        value={name}
        onChangeText={setName}
      />
      <Button
        label={saving ? '创建中' : '创建收藏夹'}
        onPress={() => {
          if (savingRef.current || !name.trim()) return;
          savingRef.current = true;
          setSaving(true);
          setError('');
          createFavoriteFolder(name.trim())
            .then(() => {
              setName('');
              setRetry(value => value + 1);
            })
            .catch((cause: Error) => setError(cause.message))
            .finally(() => {
              savingRef.current = false;
              setSaving(false);
            });
        }}
      />
      {loading ? <ActivityIndicator accessibilityLabel="加载收藏夹中" /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert">{error}</Text>
          <Button label="重试" onPress={() => setRetry(value => value + 1)} />
        </>
      ) : null}
      {!loading && !error && !folders.length ? <Text>暂无收藏夹</Text> : null}
      {folders.map(folder => (
        <Button
          key={folder.id}
          label={`${folder.title} · ${folder.media_count} 项`}
          onPress={() =>
            navigation.navigate('Favorite', {
              id: folder.id,
              title: folder.title,
            })
          }
        />
      ))}
    </Page>
  );
}

function FavoriteSearch({
  navigation,
  route,
}: StackScreenProps<Routes, 'FavoriteSearch'>) {
  const { id, query, scope = 'all' } = route.params;
  const playback = usePlayback();
  const [items, setItems] = useState<FavoriteMedia[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [adding, setAdding] = useState<VideoResult[] | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const pageInFlight = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    searchFavoriteItems(id, query, scope, page, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setItems(previous =>
          page === 1
            ? (result.medias ?? [])
            : [...previous, ...(result.medias ?? []).filter(item => !previous.some(existing => existing.id === item.id))],
        );
        setMore(result.has_more);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          pageInFlight.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [id, query, scope, page, retry]);
  const playable = items
    .filter(item => !!item.bvid && item.type === 2 && item.attr === 0)
    .map(item => ({
      bvid: item.bvid,
      title: item.title,
      author: item.upper?.name ?? '',
      mid: item.upper?.mid,
      pic: item.cover,
    }));
  const refresh = () => {
    if (refreshing) return;

    pageInFlight.current = true;
    setRefreshing(true);
    setPage(1);
    setRetry(value => value + 1);
  };
  const loadMore = () => {
    if (!more || loading || refreshing || error || pageInFlight.current) return;

    pageInFlight.current = true;
    setPage(value => value + 1);
  };
  const toggle = (bvid: string) => {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(bvid)) next.delete(bvid);
      else next.add(bvid);

      return next;
    });
  };
  return (
    <Page
      maxWidth={MAX_WIDTH.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;

        if (contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.3) loadMore();
      }}
    >
      <Title>搜索结果 - {query}</Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      {selectMode ? <View style={styles.playlistSelectionActions}>
        <PaperButton onPress={() => { setSelectMode(false); setSelected(new Set()); }}>取消</PaperButton>
        <PaperButton onPress={() => setSelected(new Set(playable.map(video => video.bvid)))}>全选</PaperButton>
        <PaperButton disabled={!selected.size} onPress={() => setAdding(playable.filter(video => selected.has(video.bvid)))}>添加 {selected.size} 首</PaperButton>
      </View> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      {items.map((item, index) => {
        const video = item.type === 2 && item.attr === 0 && item.bvid
          ? playable.find(entry => entry.bvid === item.bvid)
          : undefined;
        return (
          <View key={`${item.id}:${index}`} style={styles.searchResultRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !video, selected: !!video && selected.has(video.bvid) }}
              disabled={!video}
              style={styles.playlistTrackPress}
              onPress={() => {
                if (video && selectMode) toggle(video.bvid);
                else if (video && MULTIPAGE_VIDEO_KEYWORDS.some(keyword => video.title.includes(keyword)))
                  navigation.navigate('MultiPage', { video });
                else if (video)
                  playback.playAddedTrack(video);
              }}
              onLongPress={() => { if (video) { setSelectMode(true); setSelected(new Set([video.bvid])); } }}
            >
              {item.cover ? (
                <Image
                  source={{
                    uri: item.cover.startsWith('//')
                      ? `https:${item.cover}`
                      : item.cover,
                    headers: mediaHeaders,
                  }}
                  style={styles.listArtwork}
                />
              ) : (
                <View style={styles.listArtwork}>
                  <Text style={styles.artworkSymbol}>♫</Text>
                </View>
              )}
              <View style={styles.listText}>
                <Text style={styles.label}>{item.title}</Text>
                <Text style={styles.body}>
                  {video ? (item.upper?.name ?? '') : '已失效或不可播放'}
                </Text>
              </View>
              {selectMode && video ? <Text style={styles.chevron}>{selected.has(video.bvid) ? '☑' : '□'}</Text> : null}
            </Pressable>
            {video && !selectMode ? <Menu
              visible={menu === index}
              onDismiss={() => setMenu(null)}
              anchor={<Pressable accessibilityRole="button" accessibilityLabel={`${video.title}的操作`} style={styles.playerIconButton} onPress={() => setMenu(index)}><Text style={styles.playerIcon}>⋮</Text></Pressable>}
            >
              <Menu.Item title="下一首播放" onPress={() => {
                setMenu(null);
                if (MULTIPAGE_VIDEO_KEYWORDS.some(keyword => video.title.includes(keyword))) navigation.navigate('MultiPage', { video });
                else if (playback.queueNext(video)) setMessage('已添加到下一首播放');
                else navigation.navigate('Player', { video });
              }} />
              <Menu.Item title="查看详细信息" onPress={() => { setMenu(null); navigation.navigate('MultiPage', { video }); }} />
              <Menu.Item title="添加到歌单" onPress={() => { setMenu(null); setAdding([video]); }} />
              {video.mid ? <Menu.Item title="查看 UP 主作品" onPress={() => { setMenu(null); navigation.navigate('Uploader', { user: { mid: video.mid!, uname: video.author } }); }} /> : null}
            </Menu> : null}
          </View>
        );
      })}
      {loading ? (
        <ActivityIndicator accessibilityLabel="搜索收藏夹内容" />
      ) : null}
      {error ? (
        <>
          <Text accessibilityRole="alert">{error}</Text>
          <Button label="重试" onPress={() => setRetry(value => value + 1)} />
        </>
      ) : null}
      {!loading && !error && !items.length ? (
        <Text style={styles.emptyText}>
          没有在收藏中找到与“{query}”相关的内容
        </Text>
      ) : null}
      {more && !loading && !error ? (
        <Button label="加载更多" onPress={loadMore} />
      ) : null}
      <PlaylistPicker visible={adding !== null} batch={selectMode} videos={adding ?? []} onClose={completed => { setAdding(null); if (completed) { setSelectMode(false); setSelected(new Set()); } }} />
    </Page>
  );
}

function useVideoHistory(bvid: string | undefined) {
  const [history, setHistory] = useState(readPlayHistory);
  useEffect(() => {
    setHistory(readPlayHistory());
    const listener = storage.addOnValueChangedListener(key => {
      if (key === 'player.history' || key.startsWith('track.metadata.')) setHistory(readPlayHistory());
    });
    return () => listener.remove();
  }, []);
  return useMemo(
    () =>
      history
        .filter(record => record.video.bvid === bvid)
        .sort((a, b) => b.startTime - a.startTime)[0],
    [history, bvid],
  );
}

function useLinkedPlaylist(type: 'favorite' | 'collection' | 'series' | 'multi_page', id: number) {
  const [playlists, setPlaylists] = useState(readPlaylists);

  useEffect(() => {
    const update = () => setPlaylists(readPlaylists());
    const unsubscribe = subscribePlaylists(update);
    update();
    return unsubscribe;
  }, []);

  return findLinkedPlaylist(playlists, type, id);
}

function MultiPage({
  navigation,
  route,
}: StackScreenProps<Routes, 'MultiPage'>) {
  const initialVideo = route.params.video;
  const playback = usePlayback();
  const { isTwoPane } = useResponsiveLayout();
  const lastHistory = useVideoHistory(initialVideo.bvid);
  const [video, setVideo] = useState(initialVideo);
  const [parts, setParts] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedParts, setSelectedParts] = useState<Set<number>>(() => new Set());
  const [adding, setAdding] = useState<VideoResult[] | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [syncing, setSyncing] = useState(false);
  const syncRequest = useRef<AbortController | null>(null);
  const syncCookie = useRef('');
  useEffect(() => {
    setSyncing(false);
    return () => {
      syncRequest.current?.abort();
      syncRequest.current = null;
    };
  }, [initialVideo.bvid]);
  useEffect(() => subscribeBilibiliCookie(() => {
    if (!syncRequest.current || readBilibiliCookie() === syncCookie.current) return;
    syncRequest.current.abort();
    syncRequest.current = null;
    setSyncing(false);
    setError('B 站账号已切换，请重新同步');
  }), []);
  const remoteId = bvToAv(initialVideo.bvid);
  const linkedPlaylist = useLinkedPlaylist('multi_page', remoteId);
  function existingPlaylist() {
    return readPlaylists().find(
      item =>
        item.id === `bilibili:multi_page:${remoteId}` ||
        (item.remoteSource?.type === 'multi_page' &&
          item.remoteSource.id === remoteId),
    );
  }
  async function syncParts() {
    if (syncRequest.current) return;
    const existing = existingPlaylist();
    const playlistId = existing?.id ?? `bilibili:multi_page:${remoteId}`;
    const original = existing ? JSON.stringify(existing.tracks) : null;
    const controller = new AbortController();
    syncRequest.current = controller;
    syncCookie.current = readBilibiliCookie();
    setSyncing(true);
    setError('');
    try {
      const [details, pages] = await Promise.all([
        getVideo(initialVideo.bvid, controller.signal),
        getParts(initialVideo.bvid, controller.signal),
      ]);
      if (controller.signal.aborted || syncRequest.current !== controller || readBilibiliCookie() !== syncCookie.current) return;
      if (!pages.length) throw new Error('视频没有可同步的分 P');
      if (details.pageCount && pages.length !== details.pageCount) throw new Error('视频分 P 数据不完整，请重试');
      const tracks = partQueue(details, pages);
      updatePlaylists(previous =>
        commitRemoteTracks(
          previous,
          playlistId,
          details.title,
          tracks,
          original,
          { description: details.description, coverUrl: details.pic, remoteSource: { type: 'multi_page', id: remoteId }, remoteAuthor: remotePlaylistAuthor(details.author, details.mid) },
          Date.now(),
        ),
      );
      navigation.navigate('Playlist', { id: playlistId });
    } catch (cause) {
      if (!controller.signal.aborted && syncRequest.current === controller && readBilibiliCookie() === syncCookie.current) {
        setError(cause instanceof Error ? cause.message : '同步失败');
        controller.abort();
      }
    } finally {
      if (syncRequest.current === controller) {
        syncRequest.current = null;
        setSyncing(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void getVideo(initialVideo.bvid, controller.signal)
      .then(info => {
        if (!controller.signal.aborted)
          setVideo(previous => ({
            ...previous,
            ...info,
            pic: info.pic ?? previous.pic,
          }));
      })
      .catch(() => {});
    void getParts(initialVideo.bvid, controller.signal)
      .then(items => {
        if (!controller.signal.aborted) {
          setParts(items);
          setSelectedParts(previous => new Set([...previous].filter(cid => items.some(item => item.cid === cid))));
        }
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [initialVideo.bvid, retry]);
  const queue = partQueue(video, parts);
  const togglePart = (cid: number) => {
    setSelectedParts(previous => {
      const next = new Set(previous);
      if (next.has(cid)) next.delete(cid);
      else next.add(cid);

      return next;
    });
  };
  const resumeParts = parts.map(part => ({
    uniqueKey: `${video.bvid}:${part.cid}`,
    bilibiliMetadata: { cid: part.cid },
  }));
  const currentKey =
    !playback.ended &&
    playback.video?.bvid === video.bvid &&
    playback.selected &&
    playback.selectedVideo.current === video.bvid
      ? `${video.bvid}:${playback.selected.cid}`
      : undefined;
  const resumeIndex = findResumePartIndex(resumeParts, currentKey, lastHistory);
  const resumePart = resumeIndex >= 0 ? parts[resumeIndex] : undefined;
  const isCurrent =
    !!resumePart && currentKey === `${video.bvid}:${resumePart.cid}`;

  const playPart = (index: number) => {
    const selected = queue[index];
    if (selected) playback.playAddedTrack(selected);
  };
  const playAll = () => {
    playback.playReplacementQueue(queue);
  };
  return (
    <Page maxWidth={MAX_WIDTH.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { if (!refreshing) { setRefreshing(true); setRetry(value => value + 1); } }} />} sidebar={<>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text numberOfLines={1} style={styles.playlistToolbarTitle}>
          {video.title}
        </Text>
      </View>
      <View style={[styles.playlistHero, isTwoPane && { flexDirection: 'column' }]}>
        <PlaylistHeroArtwork id={video.bvid} title={video.title} cover={video.pic} sidebar={isTwoPane} />
        <View style={[styles.listText, isTwoPane && { alignItems: 'center', alignSelf: 'stretch', flex: 0 }]}>
          <PlaylistHeroTitle title={video.title} />
          <Text style={styles.body}>{parts.length} 首歌曲</Text>
          <Text style={styles.body}>{video.author}</Text>
        </View>
      </View>
      <View style={[styles.playlistActions, isTwoPane && { justifyContent: 'center' }]}>
        <PaperButton
          mode="contained"
          icon={linkedPlaylist ? 'arrow-right' : 'sync'}
          loading={syncing}
          disabled={syncing}
          onPress={() => {
            if (linkedPlaylist) navigation.navigate('Playlist', { id: linkedPlaylist.id });
            else void syncParts();
          }}
        >
          {linkedPlaylist ? '进入播放列表' : '同步到本地'}
        </PaperButton>
        <PaperButton
          mode="outlined"
          icon="play"
          disabled={!parts.length}
          onPress={playAll}
        >
          播放全部
        </PaperButton>
        <PaperButton icon="open-in-new" onPress={() => {
          void Linking.openURL(`https://www.bilibili.com/video/${video.bvid}`).catch(() => setMessage('无法打开原视频'));
        }}>打开原视频</PaperButton>
      </View>
      {resumePart ? <View style={[styles.resumeCard, { marginBottom: video.description ? 0 : 16 }]}>
        <ResumeCard info={{ partNumber: resumeIndex + 1, title: resumePart.part, listening: isCurrent && !playback.showPlay }} onPress={() => {
          if (isCurrent) {
            if (playback.showPlay) playback.togglePlayback();
          } else playPart(resumeIndex);
        }} />
      </View> : null}
      {video.description ? <ExpandableText text={video.description} lines={3} expandLabel="展开简介" collapseLabel="收起简介" /> : null}
      </>}>
      {syncing ? (
        <PaperButton
          onPress={() => {
            syncRequest.current?.abort();
            syncRequest.current = null;
            setSyncing(false);
          }}
        >
          取消同步
        </PaperButton>
      ) : null}
      {loading ? <ActivityIndicator accessibilityLabel="加载分 P" /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert">{error}</Text>
          <PaperButton onPress={() => setRetry(value => value + 1)}>
            重试
          </PaperButton>
        </>
      ) : null}
      {!loading && !error && !parts.length ? (
        <Text style={styles.emptyText}>暂无分 P</Text>
      ) : null}
      {selectMode ? <View style={styles.playlistSelectionActions}>
        <PaperButton onPress={() => { setSelectMode(false); setSelectedParts(new Set()); }}>取消</PaperButton>
        <PaperButton onPress={() => setSelectedParts(new Set(parts.map(part => part.cid)))}>全选</PaperButton>
        <PaperButton disabled={!selectedParts.size} onPress={() => setAdding(queue.filter(track => track.cid !== undefined && selectedParts.has(track.cid)))}>添加 {selectedParts.size} 首</PaperButton>
      </View> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      {parts.map((part, index) => (
        <View key={part.cid} style={styles.searchResultRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedParts.has(part.cid) }}
          style={styles.playlistTrackPress}
          onPress={() => { if (selectMode) togglePart(part.cid); else playPart(index); }}
          onLongPress={() => { if (!selectMode) { setSelectMode(true); setSelectedParts(new Set([part.cid])); } }}
        >
          <Text style={styles.searchResultIndex}>{selectMode ? (selectedParts.has(part.cid) ? '☑' : '□') : part.page}</Text>
          {video.pic ? (
            <Image
              source={{
                uri: video.pic.startsWith('//')
                  ? `https:${video.pic}`
                  : video.pic,
                headers: mediaHeaders,
              }}
              style={styles.listArtwork}
            />
          ) : (
            <View style={styles.listArtwork}>
              <Text style={styles.artworkSymbol}>♫</Text>
            </View>
          )}
          <View style={styles.listText}>
            <Text style={styles.label}>{part.part}</Text>
            <Text style={styles.body}>
              {video.author}
              {part.duration
                ? ` · ${Math.floor(part.duration / 60)}:${String(part.duration % 60).padStart(2, '0')}`
                : ''}
            </Text>
          </View>
        </Pressable>
        {!selectMode ? <Menu
          visible={menu === part.cid}
          onDismiss={() => setMenu(null)}
          anchor={<Pressable accessibilityRole="button" accessibilityLabel={`${part.part}的操作`} style={styles.playerIconButton} onPress={() => setMenu(part.cid)}><Text style={styles.playerIcon}>⋮</Text></Pressable>}
        >
          <Menu.Item title="下一首播放" onPress={() => { setMenu(null); const track = queue[index]; if (track && playback.queueNext(track)) setMessage('已添加到下一首播放'); else setMessage('无法添加到播放队列'); }} />
          <Menu.Item title="查看详细信息" onPress={() => { setMenu(null); setMessage('已在分 P 详情页'); }} />
          <Menu.Item title="添加到歌单" onPress={() => { setMenu(null); const track = queue[index]; if (track) setAdding([track]); }} />
          {video.mid ? <Menu.Item title="查看 UP 主作品" onPress={() => { setMenu(null); navigation.navigate('Uploader', { user: { mid: video.mid!, uname: video.author } }); }} /> : null}
        </Menu> : null}
        </View>
      ))}
      <PlaylistPicker visible={adding !== null} batch={selectMode} videos={adding ?? []} onClose={completed => { setAdding(null); if (completed) { setSelectMode(false); setSelectedParts(new Set()); } }} />
    </Page>
  );
}

function Collection({
  navigation,
  route,
}: StackScreenProps<Routes, 'Collection'>) {
  const { id, type } = route.params;
  const playback = usePlayback();
  const { isTwoPane } = useResponsiveLayout();
  const accountCookie = useSyncExternalStore(subscribeBilibiliCookie, readBilibiliCookie, readBilibiliCookie);
  const [displayedCookie, setDisplayedCookie] = useState(accountCookie);
  const [title, setTitle] = useState(type === 'series' ? '系列' : '合集');
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [details, setDetails] = useState<{
    cover?: string;
    intro?: string;
    count: number;
    author?: string;
  }>({ count: 0 });
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [adding, setAdding] = useState<VideoResult[] | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const pageInFlight = useRef(false);
  const [queueLoading, setQueueLoading] = useState(false);
  const queueRequest = useRef<AbortController | null>(null);
  const syncRequest = useRef<AbortController | null>(null);
  const [syncing, setSyncing] = useState(false);
  const syncCookie = useRef('');
  const linkedPlaylist = useLinkedPlaylist(type, id);
  useEffect(() => {
    queueRequest.current?.abort();
    queueRequest.current = null;
    pageInFlight.current = false;
    setQueueLoading(false);
    setTitle(type === 'series' ? '系列' : '合集');
    setVideos([]);
    setDetails({ count: 0 });
    setPage(1);
    setMore(false);
    setRefreshing(false);
    setSelectMode(false);
    setSelected(new Set());
    setAdding(null);
    setMenu(null);
    setMessage('');
    setDisplayedCookie(accountCookie);
  }, [accountCookie, id, type]);
  useEffect(() => {
    setSyncing(false);
    return () => {
      syncRequest.current?.abort();
      syncRequest.current = null;
    };
  }, [id, type]);
  useEffect(() => subscribeBilibiliCookie(() => {
    if (!syncRequest.current || readBilibiliCookie() === syncCookie.current) return;
    syncRequest.current.abort();
    syncRequest.current = null;
    setSyncing(false);
    setError('B 站账号已切换，请重新同步');
  }), []);

  async function syncCollection() {
    if (syncRequest.current) return;

    const playlistId =
      readPlaylists().find(
        item => item.remoteSource?.type === type && item.remoteSource.id === id,
      )?.id ?? `bilibili:${type}:${id}`;
    const existing = readPlaylists().find(item => item.id === playlistId);
    const original = existing ? JSON.stringify(existing.tracks) : null;
    const controller = new AbortController();
    syncRequest.current = controller;
    syncCookie.current = readBilibiliCookie();
    setSyncing(true);
    setError('');
    try {
      const [tracks, metadata, restoredAuthor] = await Promise.all([
        getCollectionQueue(id, type, controller.signal),
        original !== null ? Promise.resolve(undefined) : type === 'collection'
          ? getCollection(id, controller.signal).then(result => ({ title: result.info.title, description: result.info.intro, coverUrl: result.info.cover, authorName: result.info.upper?.name, authorMid: result.info.upper?.mid }))
          : getSeriesInfo(id, controller.signal).then(async result => ({ title: result.name, description: result.description, coverUrl: (await getSeriesPage(id, result.mid, 1, controller.signal)).archives?.[0]?.pic, authorName: undefined, authorMid: result.mid })),
        !existing?.remoteAuthor?.mid ? fetchRemotePlaylistAuthor(type, id, controller.signal) : Promise.resolve(undefined),
      ]);
      if (controller.signal.aborted) return;
      if (!tracks.length) throw new Error('列表没有可同步的视频');
      updatePlaylists(previous =>
        commitRemoteTracks(previous, playlistId, metadata?.title ?? title, tracks, original, { description: metadata?.description, coverUrl: metadata?.coverUrl, remoteSource: { type, id }, remoteAuthor: restoredAuthor ?? remotePlaylistAuthor(metadata?.authorName ?? tracks.find(track => track.mid === metadata?.authorMid)?.author, metadata?.authorMid) }, Date.now()),
      );
      navigation.navigate('Playlist', { id: playlistId });
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : '同步失败');
        setSyncing(false);
        controller.abort();
      }
    } finally {
      if (syncRequest.current === controller) syncRequest.current = null;
      if (!controller.signal.aborted) setSyncing(false);
    }
  }
  useEffect(() => () => queueRequest.current?.abort(), [id, type]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const load = async () => {
      if (type === 'collection') {
        const data = await getCollection(id, controller.signal, page);
        return {
          title: data.info.title,
          details: {
            cover: data.info.cover,
            intro: data.info.intro,
            count: data.info.media_count,
            author: data.info.upper?.name,
          },
          videos: (data.medias ?? []).map(item => ({
            bvid: item.bvid,
            title: item.title,
            author: item.upper?.name ?? '',
            mid: item.upper?.mid,
            pic: item.cover,
            duration: item.duration,
          })),
          more: !!data.medias?.length && page * 20 < data.info.media_count,
        };
      }
      const info = await getSeriesInfo(id, controller.signal);
      const data = await getSeriesPage(id, info.mid, page, controller.signal);
      return {
        title: info.name,
        details: { intro: info.description, count: data.page.total },
        videos: (data.archives ?? []).map(item => ({
          bvid: item.bvid,
          title: item.title,
          author: '',
          mid: info.mid,
          pic: item.pic,
          duration: item.duration,
        })),
        more: !!data.archives?.length && page * 20 < data.page.total,
      };
    };
    load()
      .then(result => {
        if (controller.signal.aborted || readBilibiliCookie() !== accountCookie) return;
        setTitle(result.title);
        setDetails(result.details);
        setVideos(previous =>
          page === 1 ? result.videos : [...previous, ...result.videos.filter(video => !previous.some(item => item.bvid === video.bvid))],
        );
        setMore(result.more);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) {
          pageInFlight.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [id, type, page, retry, accountCookie]);
  const playable = videos.filter(item => !!item.bvid);
  function refresh() {
    if (refreshing) return;

    pageInFlight.current = true;
    setRefreshing(true);
    setPage(1);
    setRetry(value => value + 1);
  }
  function loadMore() {
    if (!more || loading || refreshing || error || pageInFlight.current) return;

    pageInFlight.current = true;
    setPage(value => value + 1);
  }
  function toggle(bvid: string) {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(bvid)) next.delete(bvid);
      else next.add(bvid);

      return next;
    });
  }
  async function playAll() {
    if (queueRequest.current) return;
    const requestCookie = readBilibiliCookie();
    const controller = new AbortController();
    queueRequest.current = controller;
    setQueueLoading(true);
    setError('');
    try {
      const queue = await getCollectionQueue(id, type, controller.signal);
      if (controller.signal.aborted || readBilibiliCookie() !== requestCookie) return;
      const first = queue[0];
      if (!first) throw new Error('未找到可播放的视频');
      playback.playReplacementQueue(queue);
    } catch (cause) {
      if (!controller.signal.aborted && readBilibiliCookie() === requestCookie)
        setError(cause instanceof Error ? cause.message : '加载播放队列失败');
    } finally {
      if (queueRequest.current === controller) queueRequest.current = null;
      if (!controller.signal.aborted && readBilibiliCookie() === requestCookie) setQueueLoading(false);
    }
  }
  if (displayedCookie !== accountCookie) return <Page><ActivityIndicator accessibilityLabel="加载合集内容中" /></Page>;
  return (
    <Page
      maxWidth={MAX_WIDTH.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;

        if (contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.3) loadMore();
      }}
      sidebar={<>
      <Title>{title}</Title>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text numberOfLines={1} style={styles.playlistToolbarTitle}>
          {title}
        </Text>
      </View>
      <View style={[styles.playlistHero, isTwoPane && { flexDirection: 'column' }]}>
        <PlaylistHeroArtwork id={`${type}:${id}`} title={title} cover={details.cover} sidebar={isTwoPane} />
        <View style={[styles.listText, isTwoPane && { alignItems: 'center', alignSelf: 'stretch', flex: 0 }]}>
          <PlaylistHeroTitle title={title} />
          <Text style={styles.body}>{details.count} 首歌曲</Text>
          {details.author ? (
            <Text style={styles.body}>{details.author}</Text>
          ) : null}
        </View>
      </View>
      <View style={[styles.playlistActions, isTwoPane && { justifyContent: 'center' }]}>
        <PaperButton
          mode="contained"
          icon={linkedPlaylist ? 'arrow-right' : 'sync'}
          loading={syncing}
          disabled={syncing}
          onPress={() => {
            if (linkedPlaylist) navigation.navigate('Playlist', { id: linkedPlaylist.id });
            else void syncCollection();
          }}
        >
          {linkedPlaylist ? '进入播放列表' : '同步到本地'}
        </PaperButton>
        <PaperButton
          mode="outlined"
          icon="play"
          loading={queueLoading}
          disabled={!playable.length || queueLoading}
          onPress={() => {
            void playAll();
          }}
        >
          播放全部
        </PaperButton>
      </View>
      {details.intro ? <ExpandableText text={details.intro} lines={3} expandLabel="展开简介" collapseLabel="收起简介" /> : null}
      </>}
    >
      {syncing ? (
        <PaperButton
          onPress={() => {
            syncRequest.current?.abort();
            syncRequest.current = null;
            setSyncing(false);
          }}
        >
          取消同步
        </PaperButton>
      ) : null}
      {selectMode ? <View style={styles.playlistSelectionActions}>
        <PaperButton onPress={() => { setSelectMode(false); setSelected(new Set()); }}>取消</PaperButton>
        <PaperButton onPress={() => setSelected(new Set(playable.map(video => video.bvid)))}>全选</PaperButton>
        <PaperButton disabled={!selected.size} onPress={() => setAdding(playable.filter(video => selected.has(video.bvid)))}>添加 {selected.size} 首</PaperButton>
      </View> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      {videos.map((video, index) => (
        <View key={`${video.bvid}:${index}`} style={styles.searchResultRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !video.bvid || queueLoading, selected: selected.has(video.bvid) }}
          disabled={!video.bvid || queueLoading}
          style={styles.playlistTrackPress}
          onPress={() => {
            if (selectMode) toggle(video.bvid);
            else playback.playAddedTrack(video);
          }}
          onLongPress={() => { if (!selectMode) { setSelectMode(true); setSelected(new Set([video.bvid])); } }}
        >
          <Text style={styles.searchResultIndex}>{selectMode ? (selected.has(video.bvid) ? '☑' : '□') : index + 1}</Text>
          {video.pic ? (
            <Image
              source={{
                uri: video.pic.startsWith('//')
                  ? `https:${video.pic}`
                  : video.pic,
                headers: mediaHeaders,
              }}
              style={styles.listArtwork}
            />
          ) : (
            <View style={styles.listArtwork}>
              <Text style={styles.artworkSymbol}>♫</Text>
            </View>
          )}
          <View style={styles.listText}>
            <Text numberOfLines={2} style={styles.label}>
              {video.title}
            </Text>
            <Text style={styles.body}>
              {video.author}
              {video.bvid ? '' : ' · 暂不可播放'}
            </Text>
          </View>
        </Pressable>
        {video.bvid && !selectMode ? <Menu
          visible={menu === index}
          onDismiss={() => setMenu(null)}
          anchor={<Pressable accessibilityRole="button" accessibilityLabel={`${video.title}的操作`} style={styles.playerIconButton} onPress={() => setMenu(index)}><Text style={styles.playerIcon}>⋮</Text></Pressable>}
        >
          <Menu.Item title="下一首播放" onPress={() => { setMenu(null); if (playback.queueNext(video)) setMessage('已添加到下一首播放'); else navigation.navigate('Player', { video }); }} />
          <Menu.Item title="查看详细信息" onPress={() => { setMenu(null); navigation.navigate('MultiPage', { video }); }} />
          <Menu.Item title="添加到歌单" onPress={() => { setMenu(null); setAdding([video]); }} />
          {video.mid ? <Menu.Item title="查看 UP 主作品" onPress={() => { setMenu(null); navigation.navigate('Uploader', { user: { mid: video.mid!, uname: video.author } }); }} /> : null}
        </Menu> : null}
        </View>
      ))}
      {loading ? <ActivityIndicator accessibilityLabel="加载中" /> : null}
      {error ? (
        <>
          <Text accessibilityRole="alert">{error}</Text>
          <PaperButton onPress={() => setRetry(value => value + 1)}>
            重试
          </PaperButton>
        </>
      ) : null}
      {!loading && !error && !videos.length ? (
        <Text style={styles.emptyText}>暂无内容</Text>
      ) : null}
      {more && !loading && !error ? (
        <PaperButton onPress={loadMore}>
          加载更多
        </PaperButton>
      ) : null}
      <PlaylistPicker visible={adding !== null} batch={selectMode} videos={adding ?? []} onClose={completed => { setAdding(null); if (completed) { setSelectMode(false); setSelected(new Set()); } }} />
    </Page>
  );
}

function Favorite({ navigation, route }: StackScreenProps<Routes, 'Favorite'>) {
  const playback = usePlayback();
  const { isTwoPane } = useResponsiveLayout();
  const accountCookie = useSyncExternalStore(subscribeBilibiliCookie, readBilibiliCookie, readBilibiliCookie);
  const [displayedCookie, setDisplayedCookie] = useState(accountCookie);
  const [items, setItems] = useState<FavoriteMedia[]>([]);
  const [title, setTitle] = useState(route.params.title);
  const [info, setInfo] = useState<{
    cover?: string;
    intro?: string;
    media_count?: number;
    upper?: { name: string };
  }>();
  const [input, setInput] = useState('');
  const [menuId, setMenuId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [adding, setAdding] = useState<VideoResult[] | null>(null);
  const [message, setMessage] = useState('');
  const pageInFlight = useRef(false);
  const [pending, setPending] = useState<FavoriteMedia>();
  const [mutating, setMutating] = useState(false);
  const mutationRef = useRef<symbol | null>(null);
  const queueRequest = useRef<AbortController | null>(null);
  const [queueLoading, setQueueLoading] = useState(false);
  const [syncOptions, setSyncOptions] = useState(false);
  const [expandSync, setExpandSync] = useState(false);
  const [syncProgress, setSyncProgress] = useState('');
  const syncRequest = useRef<AbortController | null>(null);
  const syncCookie = useRef('');
  const linkedPlaylist = useLinkedPlaylist('favorite', route.params.id);
  useEffect(() => {
    queueRequest.current?.abort();
    queueRequest.current = null;
    mutationRef.current = null;
    pageInFlight.current = false;
    setQueueLoading(false);
    setMutating(false);
    setPending(undefined);
    setItems([]);
    setInfo(undefined);
    setTitle(route.params.title);
    setPage(1);
    setMore(false);
    setRefreshing(false);
    setSelectMode(false);
    setSelectedIds(new Set());
    setAdding(null);
    setMenuId(null);
    setMessage('');
    setSyncOptions(false);
    setDisplayedCookie(accountCookie);
  }, [accountCookie, route.params.id, route.params.title]);
  useEffect(() => {
    setSyncProgress('');
    return () => {
      syncRequest.current?.abort();
      syncRequest.current = null;
    };
  }, [route.params.id]);
  useEffect(() => subscribeBilibiliCookie(() => {
    if (!syncRequest.current || readBilibiliCookie() === syncCookie.current) return;
    syncRequest.current.abort();
    syncRequest.current = null;
    setSyncProgress('');
    setError('B 站账号已切换，请重新同步');
  }), []);

  async function syncFavorite(expand: boolean) {
    if (syncRequest.current) return;

    const id =
      readPlaylists().find(
        item =>
          item.remoteSource?.type === 'favorite' &&
          item.remoteSource.id === route.params.id,
      )?.id ?? `bilibili:favorite:${route.params.id}`;
    const existing = readPlaylists().find(item => item.id === id);
    const original = existing ? JSON.stringify(existing.tracks) : null;
    const controller = new AbortController();
    syncRequest.current = controller;
    syncCookie.current = readBilibiliCookie();
    setSyncOptions(false);
    setSyncProgress('正在读取收藏夹…');
    setError('');
    try {
      const [videos, metadata, restoredAuthor] = await Promise.all([
        getFavoriteQueue(route.params.id, controller.signal, true),
        original === null ? getFavoritePage(route.params.id, 1, controller.signal).then(result => result.info) : Promise.resolve(undefined),
        original !== null && !existing?.remoteAuthor?.mid ? fetchRemotePlaylistAuthor('favorite', route.params.id, controller.signal) : Promise.resolve(undefined),
      ]);
      if (original === null && !metadata)
        throw new Error('同步收藏夹失败，数据为空，收藏夹可能不存在');
      const tracks = await prepareFavoriteSync(
        videos,
        expand,
        getParts,
        controller.signal,
        (done, total) => setSyncProgress(`正在展开分 P：${done}/${total}`),
        existing?.tracks,
      );
      if (controller.signal.aborted) return;
      updatePlaylists(previous =>
        commitRemoteTracks(previous, id, metadata?.title ?? title, tracks, original, { description: metadata?.intro, coverUrl: metadata?.cover, remoteSource: { type: 'favorite', id: route.params.id }, remoteAuthor: restoredAuthor ?? remotePlaylistAuthor(metadata?.upper?.name, metadata?.upper?.mid) }, Date.now()),
      );
      navigation.navigate('Playlist', { id });
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : '同步失败');
        setSyncProgress('');
        controller.abort();
      }
    } finally {
      if (syncRequest.current === controller) syncRequest.current = null;
      if (!controller.signal.aborted) setSyncProgress('');
    }
  }

  useEffect(() => () => queueRequest.current?.abort(), [route.params.id]);

  async function playAll() {
    if (queueRequest.current) return;
    const requestCookie = readBilibiliCookie();
    const controller = new AbortController();
    queueRequest.current = controller;
    setQueueLoading(true);
    setError('');
    try {
      const queue = await getFavoriteQueue(route.params.id, controller.signal);
      if (controller.signal.aborted || readBilibiliCookie() !== requestCookie) return;
      const video = queue[0];
      if (!video) throw new Error('未找到可播放的视频');
      playback.playReplacementQueue(queue);
    } catch (cause) {
      if (!controller.signal.aborted && readBilibiliCookie() === requestCookie)
        setError(cause instanceof Error ? cause.message : '加载播放队列失败');
    } finally {
      if (queueRequest.current === controller) queueRequest.current = null;
      if (!controller.signal.aborted && readBilibiliCookie() === requestCookie) setQueueLoading(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getFavoritePage(route.params.id, page, controller.signal)
      .then(data => {
        if (controller.signal.aborted || readBilibiliCookie() !== accountCookie) return;
        if (data.info?.title) setTitle(data.info.title);
        if (data.info && page === 1) setInfo(data.info);
        setItems(previous =>
          page === 1
            ? (data.medias ?? [])
            : [...previous, ...(data.medias ?? []).filter(item => !previous.some(existing => existing.id === item.id))],
        );
        setMore(data.has_more);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted && readBilibiliCookie() === accountCookie) {
          pageInFlight.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [route.params.id, page, retry, accountCookie]);
  const playableItems = items.filter(item => item.type === 2 && item.attr === 0 && !!item.bvid);
  const toVideo = (item: FavoriteMedia): VideoResult => ({ bvid: item.bvid, title: item.title, author: item.upper?.name ?? '', mid: item.upper?.mid, pic: item.cover, duration: item.duration });
  const refresh = () => {
    if (refreshing) return;

    pageInFlight.current = true;
    setRefreshing(true);
    setPage(1);
    setRetry(value => value + 1);
  };
  const loadMore = () => {
    if (!more || loading || refreshing || error || pageInFlight.current) return;

    pageInFlight.current = true;
    setPage(value => value + 1);
  };
  const toggle = (id: number) => {
    setSelectedIds(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });
  };
  if (displayedCookie !== accountCookie) return <Page><ActivityIndicator accessibilityLabel="加载收藏内容中" /></Page>;
  return (
    <Page
      maxWidth={MAX_WIDTH.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;

        if (contentOffset.y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height * 0.3) loadMore();
      }}
      sidebar={<>
      <Title>{title}</Title>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          onPress={() => navigation.goBack()}
          style={styles.playerIconButton}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text numberOfLines={1} style={styles.playlistToolbarTitle}>
          {title}
        </Text>
      </View>
      <View style={[styles.playlistHero, isTwoPane && { flexDirection: 'column' }]}>
        <PlaylistHeroArtwork id={String(route.params.id)} title={title} cover={info?.cover} sidebar={isTwoPane} />
        <View style={[styles.listText, isTwoPane && { alignItems: 'center', alignSelf: 'stretch', flex: 0 }]}>
          <PlaylistHeroTitle title={title} />
          <Text style={styles.body}>
            {info?.media_count ?? items.length} 首歌曲
          </Text>
          {info?.upper?.name ? (
            <Text style={styles.body}>{info.upper.name}</Text>
          ) : null}
        </View>
      </View>
      <View style={[styles.playlistActions, isTwoPane && { justifyContent: 'center' }]}>
        <PaperButton
          mode="contained"
          icon={linkedPlaylist ? 'arrow-right' : 'sync'}
          disabled={!!syncProgress}
          onPress={() => {
            if (linkedPlaylist) {
              navigation.navigate('Playlist', { id: linkedPlaylist.id });
              return;
            }
            const preference = readExpandMultiPageOnSync();
            if (preference === undefined) {
              setExpandSync(false);
              setSyncOptions(true);
            } else void syncFavorite(preference);
          }}
        >
          {linkedPlaylist ? '进入播放列表' : '同步到本地'}
        </PaperButton>
        <PaperButton
          mode="outlined"
          icon="play"
          loading={queueLoading}
          disabled={
            queueLoading ||
            !items.some(item => item.type === 2 && item.attr === 0 && item.bvid)
          }
          onPress={() => {
            void playAll();
          }}
        >
          播放全部
        </PaperButton>
      </View>
      {info?.intro ? <ExpandableText text={info.intro} lines={3} expandLabel="展开简介" collapseLabel="收起简介" /> : null}
      </>}
    >
      {syncProgress ? (
        <View>
          <Text style={styles.body}>{syncProgress}</Text>
          <PaperButton
            onPress={() => {
              syncRequest.current?.abort();
              syncRequest.current = null;
              setSyncProgress('');
            }}
          >
            取消同步
          </PaperButton>
        </View>
      ) : null}
      <Portal>
        <Dialog visible={syncOptions} onDismiss={() => setSyncOptions(false)}>
          <Dialog.Title>同步选项</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.body}>
              是否将分 P 视频展开为独立曲目？此选择可在通用设置中修改。
            </Text>
            <View style={styles.settingsItem}>
              <Text style={[styles.label, styles.listText]}>展开分 P 视频</Text>
              <Switch
                accessibilityLabel="展开分 P 视频"
                value={expandSync}
                onValueChange={setExpandSync}
              />
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setSyncOptions(false)}>
              取消
            </PaperButton>
            <PaperButton
              onPress={() => {
                saveExpandMultiPageOnSync(expandSync);
                void syncFavorite(expandSync);
              }}
            >
              同步
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <Searchbar
        placeholder="搜索收藏夹内容"
        value={input}
        onChangeText={setInput}
        style={styles.searchBar}
        onSubmitEditing={() => {
          const query = input.trim();
          if (query)
            navigation.navigate('FavoriteSearch', {
              id: route.params.id,
              query,
              scope: 'this',
            });
        }}
      />
      {selectMode ? <View style={styles.playlistSelectionActions}>
        <PaperButton onPress={() => { setSelectMode(false); setSelectedIds(new Set()); }}>取消</PaperButton>
        <PaperButton onPress={() => setSelectedIds(new Set(playableItems.map(item => item.id)))}>全选</PaperButton>
        <PaperButton disabled={!selectedIds.size} onPress={() => setAdding(playableItems.filter(item => selectedIds.has(item.id)).map(toVideo))}>添加 {selectedIds.size} 首</PaperButton>
      </View> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      {items.map((item, index) => {
        const playable = item.type === 2 && item.attr === 0 && !!item.bvid;
        return (
          <View key={String(item.id)} style={styles.searchResultRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !playable || queueLoading, selected: selectedIds.has(item.id) }}
              disabled={!playable || queueLoading}
              style={styles.playlistTrackPress}
              onPress={() => {
                if (selectMode) toggle(item.id);
                else playback.playAddedTrack(toVideo(item));
              }}
              onLongPress={() => { if (!selectMode && playable) { setSelectMode(true); setSelectedIds(new Set([item.id])); } }}
            >
              <Text style={styles.searchResultIndex}>{selectMode && playable ? (selectedIds.has(item.id) ? '☑' : '□') : index + 1}</Text>
              {item.cover ? (
                <Image
                  source={{
                    uri: item.cover.startsWith('//')
                      ? `https:${item.cover}`
                      : item.cover,
                    headers: mediaHeaders,
                  }}
                  style={styles.listArtwork}
                />
              ) : (
                <View style={styles.listArtwork}>
                  <Text style={styles.artworkSymbol}>♫</Text>
                </View>
              )}
              <View style={styles.listText}>
                <Text numberOfLines={2} style={styles.label}>
                  {item.title}
                </Text>
                <Text style={styles.body}>
                  {item.upper?.name ?? ''}
                  {playable ? '' : ' · 暂不可播放'}
                </Text>
              </View>
            </Pressable>
            {playable && !selectMode ? (
              <Menu
                visible={menuId === item.id}
                onDismiss={() => setMenuId(null)}
                anchor={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title}的操作`}
                    style={styles.playerIconButton}
                    onPress={() => setMenuId(item.id)}
                  >
                    <Text style={styles.playerIcon}>⋮</Text>
                  </Pressable>
                }
              >
                <Menu.Item title="下一首播放" onPress={() => { setMenuId(null); const video = toVideo(item); if (playback.queueNext(video)) setMessage('已添加到下一首播放'); else navigation.navigate('Player', { video }); }} />
                <Menu.Item
                  title="查看详细信息"
                  onPress={() => {
                    setMenuId(null);
                    navigation.navigate('MultiPage', {
                      video: toVideo(item),
                    });
                  }}
                />
                <Menu.Item title="添加到歌单" onPress={() => { setMenuId(null); setAdding([toVideo(item)]); }} />
                {item.upper?.mid ? <Menu.Item title="查看 UP 主作品" onPress={() => { setMenuId(null); navigation.navigate('Uploader', { user: { mid: item.upper!.mid!, uname: item.upper!.name } }); }} /> : null}
                <Menu.Item
                  title="移出收藏夹"
                  onPress={() => {
                    setMenuId(null);
                    setPending(item);
                  }}
                />
              </Menu>
            ) : null}
          </View>
        );
      })}
      {loading ? (
        <ActivityIndicator accessibilityLabel="加载收藏内容中" />
      ) : null}
      {error ? (
        <>
          <Text accessibilityRole="alert">{error}</Text>
          <PaperButton onPress={() => setRetry(value => value + 1)}>
            重试
          </PaperButton>
        </>
      ) : null}
      {!loading && !error && !items.length ? (
        <Text style={styles.emptyText}>收藏夹为空</Text>
      ) : null}
      {more && !loading && !error ? (
        <PaperButton onPress={loadMore}>
          加载更多
        </PaperButton>
      ) : null}
      <PlaylistPicker visible={adding !== null} batch={selectMode} videos={adding ?? []} onClose={completed => { setAdding(null); if (completed) { setSelectMode(false); setSelectedIds(new Set()); } }} />
      <Portal>
        <Dialog
          visible={!!pending}
          dismissable={!mutating}
          onDismiss={() => setPending(undefined)}
        >
          <Dialog.Title>移出收藏夹</Dialog.Title>
          <Dialog.Content>
            <Text>确定将「{pending?.title}」移出收藏夹吗？</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton
              disabled={mutating}
              onPress={() => setPending(undefined)}
            >
              取消
            </PaperButton>
            <PaperButton
              loading={mutating}
              disabled={mutating}
              onPress={() => {
                if (mutationRef.current || !pending) return;
                const operation = Symbol('favorite-remove');
                const requestCookie = readBilibiliCookie();
                mutationRef.current = operation;
                setMutating(true);
                const selected = pending;
                removeFavoriteVideo(route.params.id, selected.bvid)
                  .then(() => {
                    if (mutationRef.current !== operation || readBilibiliCookie() !== requestCookie) return;
                    setItems(previous =>
                      previous.filter(entry => entry.id !== selected.id),
                    );
                    setInfo(previous =>
                      previous && previous.media_count !== undefined
                        ? {
                            ...previous,
                            media_count: Math.max(0, previous.media_count - 1),
                          }
                        : previous,
                    );
                    setPending(undefined);
                  })
                  .catch((cause: Error) => { if (mutationRef.current === operation && readBilibiliCookie() === requestCookie) setError(cause.message); })
                  .finally(() => {
                    if (mutationRef.current !== operation || readBilibiliCookie() !== requestCookie) return;
                    mutationRef.current = null;
                    setMutating(false);
                  });
              }}
            >
              确定移除
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function Recent({ navigation }: StackScreenProps<Routes, 'Recent'>) {
  const playback = usePlayback();
  const [records, setRecords] = useState(readPlayHistory);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [adding, setAdding] = useState<VideoResult[] | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  useFocusEffect(
    useCallback(() => {
      setRecords(readPlayHistory());
    }, []),
  );
  const tracks = recentMostPlayed(records);
  const queue = tracks.map(({ video, cid }) => ({
    ...video,
    cid,
    queueCid: cid,
  }));
  const keyFor = (video: VideoResult, cid: number | undefined) => `${video.bvid}:${cid ?? ''}`;
  const toggle = (key: string) => {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);

      return next;
    });
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>最近常听</Text>
      </View>
      <View style={styles.playlistHero}>
        <View style={[styles.playlistCover, styles.playlistCoverFallback]}>
          <Text style={styles.playlistCoverText}>♫</Text>
        </View>
        <View style={styles.listText}>
          <Text style={styles.playlistTitle}>最近常听</Text>
          <Text style={styles.body}>最近 14 天最常播放的歌曲</Text>
        </View>
      </View>
      <View style={styles.playlistActions}>
        <PaperButton
          mode="contained"
          icon="play"
          disabled={!queue.length}
          onPress={() => playback.playReplacementQueue(queue)}
        >
          播放全部
        </PaperButton>
      </View>
      {selectMode ? <View style={styles.playlistSelectionActions}>
        <PaperButton onPress={() => { setSelectMode(false); setSelected(new Set()); }}>取消</PaperButton>
        <PaperButton onPress={() => setSelected(new Set(tracks.map(({ video, cid }) => keyFor(video, cid))))}>全选</PaperButton>
        <PaperButton disabled={!selected.size} onPress={() => setAdding(queue.filter(track => selected.has(keyFor(track, track.cid))))}>添加 {selected.size} 首</PaperButton>
      </View> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.body}>{message}</Text> : null}
      {tracks.map(({ video, cid }, index) => (
        <View key={keyFor(video, cid)} style={styles.searchResultRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selected.has(keyFor(video, cid)) }}
          style={styles.playlistTrackPress}
          onPress={() => { if (selectMode) toggle(keyFor(video, cid)); else playback.playAddedTrack({ ...video, cid, queueCid: cid }); }}
          onLongPress={() => { if (!selectMode) { setSelectMode(true); setSelected(new Set([keyFor(video, cid)])); } }}
        >
          <Text style={styles.searchResultIndex}>{selectMode ? (selected.has(keyFor(video, cid)) ? '☑' : '□') : index + 1}</Text>
          {video.pic ? (
            <Image
              source={{
                uri: video.pic.startsWith('//')
                  ? `https:${video.pic}`
                  : video.pic,
                headers: mediaHeaders,
              }}
              style={styles.listArtwork}
            />
          ) : (
            <View style={styles.listArtwork}>
              <Text style={styles.artworkSymbol}>♫</Text>
            </View>
          )}
          <View style={styles.listText}>
            <Text numberOfLines={2} style={styles.label}>
              {video.title}
            </Text>
            <Text style={styles.body}>{video.author}</Text>
          </View>
        </Pressable>
        {!selectMode ? <Menu
          visible={menu === keyFor(video, cid)}
          onDismiss={() => setMenu(null)}
          anchor={<Pressable accessibilityRole="button" accessibilityLabel={`${video.title}的操作`} style={styles.playerIconButton} onPress={() => setMenu(keyFor(video, cid))}><Text style={styles.playerIcon}>⋮</Text></Pressable>}
        >
          <Menu.Item title="下一首播放" onPress={() => { setMenu(null); const track = queue[index]; if (track && playback.queueNext(track)) setMessage('已添加到下一首播放'); else navigation.navigate('Player', { video, cid }); }} />
          <Menu.Item title="查看详细信息" onPress={() => { setMenu(null); navigation.navigate('MultiPage', { video }); }} />
          <Menu.Item title="添加到本地歌单" onPress={() => { setMenu(null); const track = queue[index]; if (track) setAdding([track]); }} />
          <Menu.Item title="查看 UP 主作品" onPress={() => { setMenu(null); if (video.mid) navigation.navigate('Uploader', { user: { mid: video.mid, uname: video.author } }); else setMessage('未找到 UP 主信息'); }} />
        </Menu> : null}
        </View>
      ))}
      {!tracks.length ? (
        <Text style={styles.emptyText}>暂无播放记录</Text>
      ) : null}
      <PlaylistPicker visible={adding !== null} batch={selectMode} videos={adding ?? []} onClose={completed => { setAdding(null); if (completed) { setSelectMode(false); setSelected(new Set()); } }} />
    </Page>
  );
}

function History({ navigation, route }: StackScreenProps<Routes, 'History'>) {
  const playback = usePlayback();
  const dark = useColorScheme() === 'dark';
  const [records, setRecords] = useState(readPlayHistory);
  const [date, setDate] = useState<string | undefined>(route.params?.date);
  const [ranking, setRanking] = useState(!!route.params?.ranking);
  useEffect(() => {
    setDate(route.params?.date);
    setRanking(!!route.params?.ranking);
  }, [route.params?.date, route.params?.ranking]);
  useFocusEffect(
    useCallback(() => {
      setRecords(readPlayHistory());
    }, []),
  );
  const groups = groupHistoryByDate(records);
  const selected = groups.find(([key]) => key === date)?.[1] ?? [];
  const counts = date
    ? dailyPlayCounts(selected)
    : completedPlayCounts(records);
  const seconds = date
    ? historyDuration(selected)
    : historyDuration(records, true);
  const durationText = (duration: number) => {
    const value = Math.max(0, Math.floor(duration));
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);
    const rest = value % 60;
    return [
      hours ? `${hours} 时` : '',
      minutes ? `${minutes} 分` : '',
      rest || (!hours && !minutes) ? `${rest} 秒` : '',
    ]
      .filter(Boolean)
      .join(' ');
  };
  const title = date ?? (ranking ? '全部统计' : '播放历史');
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => {
            if (route.params?.date || route.params?.ranking) {
              navigation.goBack();
            } else if (date || ranking) {
              setDate(undefined);
              setRanking(false);
            } else navigation.goBack();
          }}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>{title}</Text>
      </View>
      {date || ranking ? (
        <>
          <View style={styles.historySummary}>
            <Text style={styles.label}>
              {date ? '当日听歌时长' : '总计听歌时长'}
            </Text>
            <Text style={styles.historyDuration}>{durationText(seconds)}</Text>
            {ranking ? (
              <Text style={styles.body}>仅统计完整播放的歌曲</Text>
            ) : null}
          </View>
          {counts.map((item, index) => {
            const isCurrent = playback.selectedVideo.current === item.video.bvid && playback.selected?.cid === item.cid;
            const duration = historyTrackDuration(item.duration ?? (typeof item.video.duration === 'number' ? item.video.duration : undefined));

            return (
            <Pressable
              key={`${item.video.bvid}:${item.cid}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isCurrent }}
              style={[styles.searchResultRow, isCurrent && { backgroundColor: dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)' }]}
              onPress={() => { if (!isCurrent) playback.playAddedTrack({ ...item.video, cid: item.cid, queueCid: item.cid }); }}
            >
              <Text style={styles.searchResultIndex}>{index + 1}</Text>
              {item.video.pic ? (
                <Image
                  source={{
                    uri: item.video.pic.startsWith('//')
                      ? `https:${item.video.pic}`
                      : item.video.pic,
                    headers: mediaHeaders,
                  }}
                  style={styles.listArtwork}
                />
              ) : (
                <View style={styles.listArtwork}>
                  <Text style={styles.artworkSymbol}>♫</Text>
                </View>
              )}
              <View style={styles.listText}>
                <Text numberOfLines={2} style={styles.label}>
                  {item.video.title}
                </Text>
                <Text numberOfLines={1} style={styles.body}>
                  {item.video.author}{duration ? ` · ${duration}` : ''}
                </Text>
              </View>
              <View style={styles.historyCount}>
                <Text style={styles.playerActionText}>{item.count}</Text>
                <Text style={styles.body}>次播放</Text>
              </View>
            </Pressable>
          );
          })}
          {!counts.length ? (
            <Text style={styles.emptyText}>暂无数据</Text>
          ) : null}
        </>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            style={styles.settingsItem}
            onPress={() => setRanking(true)}
          >
            <View style={styles.listText}>
              <Text style={styles.label}>播放排行</Text>
              <Text style={styles.body}>查看完整播放的歌曲与总时长</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <Text style={styles.sectionTitle}>按日期查看</Text>
          {groups.map(([key, entries]) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              style={styles.settingsItem}
              onPress={() => setDate(key)}
            >
              <View style={styles.listText}>
                <Text style={styles.label}>{key}</Text>
                <Text style={styles.body}>{entries.length} 次播放</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
          {!groups.length ? (
            <Text style={styles.emptyText}>暂无播放历史</Text>
          ) : null}
        </>
      )}
    </Page>
  );
}

function BBAccount({ navigation }: StackScreenProps<Routes, 'BBAccount'>) {
  const [session, setSession] = useState(readBBPlayerSession);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState(session?.account.name ?? '');
  const [face, setFace] = useState(session?.account.face ?? '');
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const controller = useRef<AbortController | null>(null);
  const cloudRequest = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useFocusEffect(useCallback(() => {
    const current = readBBPlayerSession();
    setSession(current);
    if (current) { setName(current.account.name); setFace(current.account.face ?? ''); }
    const listener = storage.addOnValueChangedListener(key => {
      if (key !== 'bbplayer.session') return;
      const current = readBBPlayerSession();
      setSession(current);
      setName(current?.account.name ?? '');
      setFace(current?.account.face ?? '');
    });
    return () => listener.remove();
  }, []));
  async function syncCloud(account: NonNullable<ReturnType<typeof readBBPlayerSession>>, request: AbortController) {
    setMessage('正在同步云端共享歌单…');
    try {
      const summary = await restoreSharedMemberships(account.account.id, {
        list: async () => (await getMyPlaylists(account.token, request.signal)).playlists,
        changes: id => getSharedChanges(id, account.token, request.signal),
        isCurrent: () => !request.signal.aborted && readBBPlayerSession()?.token === account.token,
        read: readPlaylists,
        update: updatePlaylists,
      });
      if (!request.signal.aborted && readBBPlayerSession()?.token === account.token)
        setMessage(summary.failed ? `已恢复 ${summary.restored} 个共享歌单，${summary.failed} 个同步失败` : `已同步云端共享歌单，恢复 ${summary.restored} 个`);
    } catch {
      if (!request.signal.aborted && readBBPlayerSession()?.token === account.token)
        setMessage('云端共享歌单同步失败，可稍后重试');
    }
  }
  function retryCloud() {
    if (busy || !session || controller.current || cloudRequest.current) return;
    const request = new AbortController();
    controller.current = request;
    cloudRequest.current = request;
    setBusy(true);
    setError('');
    void syncCloud(session, request).finally(() => {
      if (cloudRequest.current === request) cloudRequest.current = null;
      if (controller.current === request) controller.current = null;
      if (!request.signal.aborted) setBusy(false);
    });
  }
  function submit() {
    if (busy || controller.current) return;
    if (username.trim().length < 3 || password.length < 8) {
      setError('用户名至少 3 位，密码至少 8 位');
      return;
    }
    const request = new AbortController();
    const startingToken = readBBPlayerSession()?.token;
    controller.current = request;
    setBusy(true);
    setError('');
    setMessage('');
    authenticateBBPlayer(username, password, register, request.signal, {
      name: name.trim() || username.trim(),
      face: face.trim() || undefined,
    })
      .then(async result => {
        if (request.signal.aborted || readBBPlayerSession()?.token !== startingToken) return;
        saveBBPlayerSession(result);
        setSession(result);
        setName(result.account.name);
        setFace(result.account.face ?? '');
        setPassword('');
        await syncCloud(result, request);
      })
      .catch(cause => {
        if (!request.signal.aborted && readBBPlayerSession()?.token === startingToken)
          setError(cause instanceof Error ? cause.message : '登录失败');
      })
      .finally(() => {
        if (controller.current === request) controller.current = null;
        if (!request.signal.aborted) setBusy(false);
      });
  }
  function updateAccount(refresh: boolean) {
    if (busy || !session || controller.current) return;
    if (readBBPlayerSession()?.token !== session.token) {
      setError('账号已切换，请重新操作');
      return;
    }
    if (!refresh && !name.trim()) {
      setError('请输入昵称');
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError('');
    setMessage('');
    const operation = refresh
      ? getBBPlayerAccount(session.token, request.signal)
      : updateBBPlayerProfile(session.token, name, face, request.signal);
    operation
      .then(({ account }) => {
        if (request.signal.aborted || readBBPlayerSession()?.token !== session.token) return;
        const next = { ...session, account };
        saveBBPlayerSession(next);
        setSession(next);
        setName(account.name);
        setFace(account.face ?? '');
        setMessage(refresh ? '账号信息已刷新' : '资料已保存');
      })
      .catch(cause => {
        if (!request.signal.aborted && readBBPlayerSession()?.token === session.token)
          setError(cause instanceof Error ? cause.message : '账号操作失败');
      })
      .finally(() => {
        if (controller.current === request) controller.current = null;
        if (!request.signal.aborted) setBusy(false);
      });
  }
  function fillBilibili() {
    if (busy || controller.current) return;
    const cookie = readBilibiliCookie();
    const accountToken = readBBPlayerSession()?.token;
    if (!cookie) {
      setError('请先登录 Bilibili 账号');
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError('');
    setMessage('');
    getAccount(request.signal)
      .then(account => {
        if (request.signal.aborted || readBilibiliCookie() !== cookie || readBBPlayerSession()?.token !== accountToken) return;
        if (!account.isLogin) throw new Error('Bilibili 登录状态已失效');
        setName(account.uname);
        setFace(account.face ?? '');
        setMessage('已填充 Bilibili 资料');
      })
      .catch(cause => {
        if (!request.signal.aborted && readBilibiliCookie() === cookie && readBBPlayerSession()?.token === accountToken)
          setError(cause instanceof Error ? cause.message : '读取资料失败');
      })
      .finally(() => {
        if (controller.current === request) controller.current = null;
        if (!request.signal.aborted) setBusy(false);
      });
  }
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playbackSettingsHeader}>
        <PaperIconButton icon="arrow-left" accessibilityLabel="返回" size={24} onPress={() => navigation.goBack()} />
        <View style={styles.listText}><Title textStyle={styles.playbackSettingsTitle}>BBPlayer 账号</Title></View>
      </View>
      {session ? (
        <>
          <SettingsSectionTitle title="个人资料" first />
          <View style={styles.accountProfile}>
            {session.account.face ? (
              <Image
                source={{ uri: session.account.face }}
                style={styles.accountAvatar}
              />
            ) : (
              <View
                style={[styles.accountAvatar, styles.playlistCoverFallback]}
              >
                <Text style={styles.playlistCoverText}>
                  {session.account.name.slice(0, 1)}
                </Text>
              </View>
            )}
            <View style={styles.listText}>
              <Text style={styles.label}>{session.account.name}</Text>
              <Text style={styles.body}>@{session.account.username}</Text>
            </View>
          </View>
          <View style={styles.accountForm}>
            <PaperTextInput
              label="昵称" mode="outlined"
              accessibilityLabel="昵称"
              value={name}
              onChangeText={setName}
            />
            <PaperTextInput
              label="头像 URL" mode="outlined"
              accessibilityLabel="头像 URL"
              value={face}
              onChangeText={setFace}
              autoCapitalize="none"
            />
            <PaperButton
              mode="contained"
              disabled={busy}
              onPress={() => updateAccount(false)}
            >
              保存资料
            </PaperButton>
            <PaperButton disabled={busy} onPress={() => updateAccount(true)}>
              刷新账号信息
            </PaperButton>
            <PaperButton onPress={() => navigation.navigate('SharedPlaylists')}>
              我参与的共享歌单
            </PaperButton>
            <PaperButton disabled={busy} onPress={retryCloud}>恢复云端共享歌单</PaperButton>
            <PaperButton
              onPress={() => {
                controller.current?.abort();
                controller.current = null;
                cloudRequest.current = null;
                saveBBPlayerSession(null);
                setSession(null);
                setName('');
                setFace('');
                setBusy(false);
                setMessage('');
              }}
            >
              退出登录
            </PaperButton>
          </View>
        </>
      ) : (
        <>
          <SettingsSectionTitle title="登录 / 注册" first />
          <View style={styles.accountForm}>
            <Text style={styles.sectionTitle}>登录 BBPlayer 账号</Text>
            <Text style={styles.body}>
              登录后可以订阅共享歌单并同步到本地。
            </Text>
            <View style={styles.accountSegments}>
              {(['登录', '注册'] as const).map((label, index) => (
                <Pressable
                  key={label}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: register === (index === 1) }}
                  style={[
                    styles.accountSegment,
                    register === (index === 1) && styles.accountSegmentActive,
                  ]}
                  onPress={() => {
                    setRegister(index === 1);
                    setError('');
                    setMessage('');
                  }}
                >
                  <Text style={styles.label}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <PaperTextInput
              label="用户名" mode="outlined"
              accessibilityLabel="BBPlayer 用户名"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
            <PaperTextInput
              label="密码" mode="outlined"
              accessibilityLabel="BBPlayer 密码"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            {register ? (
              <>
                <PaperTextInput
                  label="昵称" mode="outlined"
                  accessibilityLabel="昵称"
                  value={name}
                  onChangeText={setName}
                />
                <PaperTextInput
                  label="头像 URL" mode="outlined"
                  accessibilityLabel="头像 URL"
                  value={face}
                  onChangeText={setFace}
                  autoCapitalize="none"
                />
                <PaperButton disabled={busy} onPress={fillBilibili}>
                  使用 Bilibili 资料填充
                </PaperButton>
              </>
            ) : null}
            <PaperButton
              mode="contained"
              loading={busy}
              disabled={busy}
              onPress={submit}
            >
              {register ? '注册' : '登录'}
            </PaperButton>
          </View>
        </>
      )}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {message}
        </Text>
      ) : null}
    </Page>
  );
}

function ExternalImport({
  navigation,
  route,
}: StackScreenProps<Routes, 'ExternalImport'>) {
  const { id, source } = route.params;
  const [data, setData] = useState<ExternalPlaylist>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [matches, setMatches] = useState<(VideoResult | null | undefined)[]>(
    [],
  );
  const [syncing, setSyncing] = useState(false);
  const [manualIndex, setManualIndex] = useState<number | null>(null);
  const [manualQuery, setManualQuery] = useState('');
  const [manualResults, setManualResults] = useState<VideoResult[]>([]);
  const [manualBusy, setManualBusy] = useState(false);
  const [manualError, setManualError] = useState('');
  const [confirmSave, setConfirmSave] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);
  const matchesRef = useRef<(VideoResult | null | undefined)[]>([]);
  const sessionKey = `external.session.${source}.${id}`;
  const matchRequest = useRef<AbortController | null>(null);
  const manualRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setData(undefined);
    setMatches([]);
    matchesRef.current = [];
    const cached = parseExternalSession(storage.getString(sessionKey));
    setSessionSaved(!!cached);
    fetchExternalPlaylist(source, id, neteaseCrypto, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          const restored = restoreExternalMatches(result, cached);
          setData(result);
          matchesRef.current = restored;
          setMatches(restored);
          if (cached) {
            try {
              storage.set(
                sessionKey,
                serializeExternalSession(result, restored),
              );
              setSessionSaved(true);
            } catch {
              setSessionSaved(false);
              setError('匹配进度保存失败，请尽快保存歌单');
            }
          }
        }
      })
      .catch(cause => {
        if (!controller.signal.aborted) {
          if (cached) {
            const restored = restoreExternalMatches(cached.playlist, cached);
            setData(cached.playlist);
            matchesRef.current = restored;
            setMatches(restored);
          }
          setError(
            `${cause instanceof Error ? cause.message : '获取外部歌单失败'}${cached ? '，已恢复本地匹配进度' : ''}`,
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      matchRequest.current?.abort();
      manualRequest.current?.abort();
    };
  }, [id, source, retry]);
  const setMatch = (index: number, value: VideoResult | null) => {
    if (!data) return;
    const next = matchesRef.current.map((previous, i) =>
      i === index ? value : previous,
    );
    matchesRef.current = next;
    setMatches(next);
    try {
      storage.set(sessionKey, serializeExternalSession(data, next));
      setSessionSaved(true);
    } catch {
      setSessionSaved(false);
      setError('匹配进度保存失败，请尽快保存歌单');
    }
  };
  const pause = () => {
    matchRequest.current?.abort();
    matchRequest.current = null;
    setSyncing(false);
  };
  const start = async () => {
    if (!data || matchRequest.current) return;
    const pending = matches
      .map((result, index) => (result === undefined ? index : -1))
      .filter(index => index >= 0);
    const failed = matches
      .map((result, index) => (result === null ? index : -1))
      .filter(index => index >= 0);
    const indexes = pending.length
      ? pending
      : failed.length
        ? failed
        : data.tracks.map((_, index) => index);
    const controller = new AbortController();
    matchRequest.current = controller;
    setSyncing(true);
    setError('');
    try {
      for (const index of indexes) {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => {
            controller.signal.removeEventListener('abort', abort);
            resolve();
          }, 1200);
          const abort = () => {
            clearTimeout(timer);
            reject(new Error('已暂停'));
          };
          if (controller.signal.aborted) abort();
          else
            controller.signal.addEventListener('abort', abort, { once: true });
        });
        const track = data.tracks[index];
        const timeout = new AbortController();
        const abort = () => timeout.abort();
        controller.signal.addEventListener('abort', abort, { once: true });
        const timer = setTimeout(abort, 15000);
        let result: VideoResult | null = null;
        try {
          const query = `${track.title} ${track.translatedTitle ?? ''} - ${track.artists.join(' ')}`;
          result = bestExternalMatch(
            (await searchVideos(query, 1, timeout.signal, true)).videos,
            track,
          );
        } catch {
          /* 单首失败保留重试入口 */
        } finally {
          clearTimeout(timer);
          controller.signal.removeEventListener('abort', abort);
        }
        if (controller.signal.aborted) break;
        setMatch(index, result);
      }
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : '匹配失败');
    } finally {
      if (matchRequest.current === controller) {
        matchRequest.current = null;
        setSyncing(false);
      }
    }
  };
  const openManual = (index: number) => {
    if (!data) return;
    if (syncing) pause();
    manualRequest.current?.abort();
    setManualIndex(index);
    setManualQuery(
      `${data.tracks[index].title} - ${data.tracks[index].artists.join(' ')}`,
    );
    setManualResults([]);
    setManualError('');
    setManualBusy(false);
  };
  const manualSearch = () => {
    const query = manualQuery.trim();
    if (!query) return;
    manualRequest.current?.abort();
    const controller = new AbortController();
    manualRequest.current = controller;
    setManualBusy(true);
    setManualError('');
    searchVideos(query, 1, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setManualResults(result.videos);
      })
      .catch(cause => {
        if (!controller.signal.aborted)
          setManualError(cause instanceof Error ? cause.message : '搜索失败');
      })
      .finally(() => {
        if (manualRequest.current === controller) {
          manualRequest.current = null;
          setManualBusy(false);
        }
      });
  };
  const closeManual = () => {
    manualRequest.current?.abort();
    manualRequest.current = null;
    setManualBusy(false);
    setManualIndex(null);
  };
  const save = () => {
    if (!data) return;
    const seen = new Set<string>();
    const tracks = matches
      .filter((value): value is VideoResult => !!value)
      .filter(video => {
        const key = `${video.bvid}:${video.cid ?? ''}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    if (!tracks.length) {
      setError('请先匹配至少一首歌曲');
      setConfirmSave(false);
      return;
    }
    const playlistId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      updatePlaylists(previous => [
        ...previous,
        { id: playlistId, title: data.title, tracks },
      ]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '保存歌单失败');
      setConfirmSave(false);
      return;
    }
    try {
      storage.remove(sessionKey);
    } catch {
      /* 歌单已保存，过期会话可在后续覆盖。 */
    }
    setConfirmSave(false);
    pause();
    navigation.replace('Playlist', { id: playlistId });
  };
  const completed = matches.filter(result => result !== undefined).length;
  const matched = matches.filter(Boolean).length;
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <Title>外部歌单匹配</Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      {loading ? <ActivityIndicator accessibilityLabel="加载外部歌单" /> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {!loading && !data ? (
        <PaperButton onPress={() => setRetry(value => value + 1)}>
          重试
        </PaperButton>
      ) : null}
      {data ? (
        <>
          {completed > 0 && sessionSaved ? (
            <Text style={styles.sharedHint}>
              匹配进度已暂存，保存后会写入本地歌单。
            </Text>
          ) : null}
          <View style={styles.playlistHero}>
            {data.coverUrl ? (
              <Image
                source={{ uri: data.coverUrl.replace(/^http:/, 'https:') }}
                style={styles.playlistCover}
              />
            ) : (
              <View
                style={[styles.playlistCover, styles.playlistCoverFallback]}
              >
                <Text style={styles.playlistCoverText}>♫</Text>
              </View>
            )}
            <View style={styles.listText}>
              <Text style={styles.playlistTitle}>{data.title}</Text>
              <Text style={styles.body}>
                {data.author} · {data.trackCount} 首
              </Text>
            </View>
          </View>
          {data.trackCount > data.tracks.length ? (
            <Text style={styles.body}>
              接口仅返回 {data.tracks.length} 首，未返回的歌曲无法匹配。
            </Text>
          ) : null}
          <Text style={styles.body}>
            已处理 {completed}/{data.tracks.length} · 已匹配 {matched}
          </Text>
          <View style={styles.playlistActions}>
            <PaperButton
              mode="contained"
              disabled={!data.tracks.length}
              onPress={syncing ? pause : () => void start()}
            >
              {syncing
                ? '暂停'
                : completed === 0
                  ? '开始匹配'
                  : completed < data.tracks.length
                    ? '继续匹配'
                    : matched < data.tracks.length
                      ? '继续匹配失败项'
                      : '重新匹配全部'}
            </PaperButton>
            <PaperButton
              disabled={!matched || syncing}
              onPress={() =>
                matched < data.tracks.length ? setConfirmSave(true) : save()
              }
            >
              保存
            </PaperButton>
          </View>
          {data.tracks.map((track, index) => (
            <Pressable
              key={index}
              accessibilityRole="button"
              style={styles.listRow}
              onPress={() => openManual(index)}
            >
              <View style={styles.listText}>
                <Text style={styles.label}>
                  {track.title}
                  {track.translatedTitle ? ` (${track.translatedTitle})` : ''}
                </Text>
                <Text style={styles.body}>
                  {track.artists.join(', ')} · {track.album}
                </Text>
                <Text style={styles.body}>
                  {matches[index] === undefined
                    ? '等待匹配'
                    : matches[index] === null
                      ? '未匹配，点击手动选择'
                      : `已匹配：${matches[index]?.title} · ${matches[index]?.author}`}
                </Text>
              </View>
              <Text style={styles.chevron}>✎</Text>
            </Pressable>
          ))}
        </>
      ) : null}
      <Portal>
        <Dialog visible={manualIndex !== null} onDismiss={closeManual}>
          <Dialog.Title>手动匹配</Dialog.Title>
          <Dialog.Content>
            <TextInput
              accessibilityLabel="搜索歌曲"
              style={styles.input}
              value={manualQuery}
              onChangeText={setManualQuery}
              onSubmitEditing={manualSearch}
            />
            <PaperButton disabled={manualBusy} onPress={manualSearch}>
              搜索 Bilibili
            </PaperButton>
            {manualBusy ? <ActivityIndicator /> : null}
            {manualError ? (
              <Text accessibilityRole="alert">{manualError}</Text>
            ) : null}
            <ScrollView style={styles.dialogList}>
              {manualResults.map(video => (
                <Pressable
                  key={video.bvid}
                  style={styles.dialogOption}
                  onPress={() => {
                    const index = manualIndex;
                    if (index !== null) setMatch(index, video);
                    closeManual();
                  }}
                >
                  <Text style={styles.label}>{video.title}</Text>
                  <Text style={styles.body}>
                    {video.author} · {video.duration}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={closeManual}>取消</PaperButton>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={confirmSave} onDismiss={() => setConfirmSave(false)}>
          <Dialog.Title>保存已匹配歌曲？</Dialog.Title>
          <Dialog.Content>
            <Text>
              还有 {data ? data.tracks.length - matched : 0}{' '}
              首未匹配，保存后只包含已匹配的歌曲。
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setConfirmSave(false)}>
              取消
            </PaperButton>
            <PaperButton onPress={save}>仍要保存</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function Sharing({ navigation, route }: StackScreenProps<Routes, 'Sharing'>) {
  const [playlist, setPlaylist] = useState(() =>
    readPlaylists().find(item => item.id === route.params.playlistId),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [invite, setInvite] = useState<string | null>(null);
  const [members, setMembers] = useState<
    { account_id: string; name: string; role: ShareRole }[]
  >([]);
  const [confirm, setConfirm] = useState<'create' | 'leave' | 'rotate' | null>(
    null,
  );
  const operation = useRef<AbortController | null>(null);
  const [session, setSession] = useState(readBBPlayerSession);
  useFocusEffect(
    useCallback(() => {
      setSession(readBBPlayerSession());
      setPlaylist(
        readPlaylists().find(item => item.id === route.params.playlistId),
      );
    }, [route.params.playlistId]),
  );
  const belongsToAccount =
    !playlist?.shareId || playlist.shareAccountId === session?.account.id;
  useEffect(
    () => () => {
      operation.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (
      !playlist?.shareId ||
      !playlist.shareRole ||
      !session ||
      !belongsToAccount
    )
      return;
    if (playlist.shareRole === 'subscriber') return;
    const controller = new AbortController();
    const requests: Promise<unknown>[] = [
      getMembers(playlist.shareId, session.token, controller.signal).then(
        result => {
          if (!controller.signal.aborted) setMembers(result.members);
        },
      ),
    ];
    if (playlist.shareRole === 'owner')
      requests.push(
        getInvite(playlist.shareId, session.token, controller.signal).then(
          result => {
            if (!controller.signal.aborted)
              setInvite(result.editor_invite_code);
          },
        ),
      );
    Promise.all(requests).catch(cause => {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : '获取共享信息失败');
    });
    return () => controller.abort();
  }, [
    playlist?.shareId,
    playlist?.shareRole,
    session?.token,
    belongsToAccount,
  ]);
  const perform = async (kind: 'create' | 'leave' | 'rotate') => {
    if (busy || !playlist || !session || !belongsToAccount) return;
    const controller = new AbortController();
    operation.current = controller;
    setBusy(true);
    setError('');
    setMessage('');
    setConfirm(null);
    try {
      if (kind === 'create') {
        const snapshot = playlist.tracks;
        const result = await createSharedPlaylist(
          playlist.title,
          snapshot,
          session.token,
          controller.signal,
          playlist.description,
          playlist.coverUrl,
        );
        if (
          controller.signal.aborted ||
          readBBPlayerSession()?.token !== session.token
        )
          return;
        const updated = updatePlaylists(items => {
          const current = items.find(item => item.id === playlist.id);
          const unchanged =
            current &&
            !current.shareId &&
            current.title === playlist.title &&
            current.description === playlist.description &&
            current.coverUrl === playlist.coverUrl &&
            JSON.stringify(current.tracks) === JSON.stringify(snapshot);
          const shared = {
            ...(unchanged ? current : playlist),
            id: unchanged
              ? playlist.id
              : `shared:${session.account.id}:${result.playlist.id}`,
            tracks: snapshot,
            shareId: result.playlist.id,
            shareRole: 'owner' as const,
            shareAccountId: session.account.id,
          };
          return unchanged
            ? items.map(item => (item.id === playlist.id ? shared : item))
            : [...items, shared];
        });
        const shared = updated.find(
          item =>
            item.shareId === result.playlist.id &&
            item.shareAccountId === session.account.id,
        );
        if (shared && shared.id !== playlist.id) {
          navigation.replace('Sharing', { playlistId: shared.id });
          return;
        }
        setPlaylist(shared);
        setMessage('共享歌单已创建');
      } else if (
        kind === 'rotate' &&
        playlist.shareId &&
        playlist.shareRole === 'owner'
      ) {
        const result = await rotateInvite(
          playlist.shareId,
          session.token,
          controller.signal,
        );
        if (
          !controller.signal.aborted &&
          readBBPlayerSession()?.token === session.token
        ) {
          setInvite(result.editor_invite_code);
          setMessage('协作邀请链接已更新');
        }
      } else if (kind === 'leave' && playlist.shareId && playlist.shareRole) {
        await leaveShared(
          playlist.shareId,
          playlist.shareRole,
          session.token,
          controller.signal,
        );
        if (
          controller.signal.aborted ||
          readBBPlayerSession()?.token !== session.token
        )
          return;
        updatePlaylists(items => items);
        discardSharedTitle(session.account.id, playlist.shareId);
        discardSharedRemovals(session.account.id, playlist.shareId);
        discardSharedAdditions(session.account.id, playlist.shareId);
        discardSharedReorders(session.account.id, playlist.shareId);
        updatePlaylists(items =>
          items.flatMap(item => {
            if (
              item.id !== playlist.id ||
              item.shareId !== playlist.shareId ||
              item.shareAccountId !== session.account.id
            )
              return [item];
            if (playlist.shareRole === 'subscriber') return [];
            const {
              shareId: _shareId,
              shareRole: _shareRole,
              shareAccountId: _shareAccountId,
              shareUpdatedAt: _shareUpdatedAt,
              ...local
            } = item;
            return [local];
          }),
        );
        navigation.goBack();
      }
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : '操作失败');
    } finally {
      if (operation.current === controller) {
        operation.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  };
  const copy = (value: string) => {
    Clipboard.setString(value);
    setMessage('链接已复制');
  };
  const roleLabel = { owner: '创建者', editor: '协作者', subscriber: '订阅者' };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <Title>共享歌单</Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      {!playlist ? (
        <Text style={styles.body}>找不到本地歌单</Text>
      ) : (
        <>
          <Text style={styles.sectionTitle}>{playlist.title}</Text>
          {!session ? (
            <>
              <Text style={styles.body}>请先登录 BBPlayer 账号。</Text>
              <PaperButton onPress={() => navigation.navigate('BBAccount')}>
                登录
              </PaperButton>
            </>
          ) : !belongsToAccount ? (
            <Text style={styles.body}>
              请切换到订阅该歌单的 BBPlayer 账号。
            </Text>
          ) : !playlist.shareId ? (
            <>
              <Text style={styles.body}>
                创建共享歌单将上传当前歌单及歌曲信息。
              </Text>
              <PaperButton
                mode="contained"
                disabled={busy}
                onPress={() => setConfirm('create')}
              >
                创建共享歌单
              </PaperButton>
            </>
          ) : (
            <>
              <Text style={styles.body}>
                身份：
                {playlist.shareRole ? roleLabel[playlist.shareRole] : '未知'}
              </Text>
              <PaperButton
                mode="outlined"
                onPress={() => copy(sharingUrl(playlist.shareId!))}
              >
                复制订阅链接
              </PaperButton>
              {playlist.shareRole === 'owner' ? (
                <>
                  <Text style={styles.settingsSection}>协作邀请</Text>
                  <Text style={styles.body}>
                    {invite
                      ? '协作链接允许受邀者编辑歌单。'
                      : '尚未生成协作邀请链接。'}
                  </Text>
                  {invite ? (
                    <PaperButton
                      onPress={() =>
                        copy(sharingUrl(playlist.shareId!, invite))
                      }
                    >
                      复制协作链接
                    </PaperButton>
                  ) : null}
                  <PaperButton
                    disabled={busy}
                    onPress={() => setConfirm('rotate')}
                  >
                    {invite ? '重置协作链接' : '生成协作链接'}
                  </PaperButton>
                </>
              ) : null}
              {playlist.shareRole !== 'subscriber' ? (
                <>
                  <Text style={styles.settingsSection}>成员</Text>
                  {members.map(member => (
                    <View key={member.account_id} style={styles.settingsItem}>
                      <Text style={[styles.label, styles.listText]}>
                        {member.name}
                      </Text>
                      <Text style={styles.body}>{roleLabel[member.role]}</Text>
                    </View>
                  ))}
                </>
              ) : null}
              <PaperButton
                disabled={busy || !playlist.shareRole}
                onPress={() => setConfirm('leave')}
              >
                {playlist.shareRole === 'owner'
                  ? '删除共享歌单'
                  : '退出共享歌单'}
              </PaperButton>
            </>
          )}
        </>
      )}
      {busy ? (
        <ActivityIndicator accessibilityLabel="正在处理共享歌单" />
      ) : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {message}
        </Text>
      ) : null}
      <Portal>
        <Dialog visible={confirm !== null} onDismiss={() => setConfirm(null)}>
          <Dialog.Title>
            {confirm === 'create'
              ? '创建共享歌单？'
              : confirm === 'rotate'
                ? '更新协作链接？'
                : playlist?.shareRole === 'owner'
                  ? '删除共享歌单？'
                  : '退出共享歌单？'}
          </Dialog.Title>
          <Dialog.Content>
            <Text>
              {confirm === 'create'
                ? '当前歌单和曲目信息将上传至 BBPlayer 服务。'
                : confirm === 'rotate'
                  ? '生成新链接后，旧协作邀请链接将失效。'
                  : playlist?.shareRole === 'owner'
                    ? '所有成员将失去访问权限，本地歌单会保留。'
                    : playlist?.shareRole === 'subscriber'
                      ? '退出后将移除本地订阅副本。'
                      : '退出后将保留本地歌单副本。'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setConfirm(null)}>取消</PaperButton>
            <PaperButton
              onPress={() => {
                if (confirm) void perform(confirm);
              }}
            >
              确定
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function SharedPlaylists({
  navigation,
}: StackScreenProps<Routes, 'SharedPlaylists'>) {
  const [items, setItems] = useState<
    { id: string; title: string; role: ShareRole }[]
  >([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let controller: AbortController | null = null;
      const load = () => {
        controller?.abort();
        const session = readBBPlayerSession();
        setItems([]);
        if (!session) {
          setError('请先登录 BBPlayer 账号');
          setLoading(false);
          return;
        }
        const request = new AbortController();
        controller = request;
        setLoading(true);
        setError('');
        const current = () => !request.signal.aborted && readBBPlayerSession()?.token === session.token;
        getMyPlaylists(session.token, request.signal)
          .then(result => { if (current()) setItems(result.playlists); })
          .catch(cause => {
            if (current()) setError(cause instanceof Error ? cause.message : '获取共享歌单失败');
          })
          .finally(() => { if (current()) setLoading(false); });
      };
      load();
      const listener = storage.addOnValueChangedListener(key => {
        if (key === 'bbplayer.session') load();
      });
      return () => { controller?.abort(); listener.remove(); };
    }, [retry]),
  );
  const roleText = { owner: '创建者', editor: '协作者', subscriber: '订阅者' };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>我参与的共享歌单</Text>
        <PaperButton
          disabled={loading}
          onPress={() => setRetry(value => value + 1)}
        >
          刷新
        </PaperButton>
      </View>
      {loading ? (
        <ActivityIndicator accessibilityLabel="加载共享歌单" />
      ) : error ? (
        <>
          <Text accessibilityRole="alert">{error}</Text>
          <PaperButton onPress={() => setRetry(value => value + 1)}>
            重试
          </PaperButton>
        </>
      ) : items.length ? (
        items.map(item => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            style={styles.listRow}
            onPress={() =>
              navigation.navigate('SharedPreview', { id: item.id })
            }
          >
            <View style={styles.listArtwork}>
              <Text style={styles.artworkSymbol}>
                {item.title.charAt(0) || '♫'}
              </Text>
            </View>
            <View style={styles.listText}>
              <Text style={styles.label}>{item.title}</Text>
              <Text style={styles.body}>{roleText[item.role]}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))
      ) : (
        <Text style={styles.emptyText}>暂无共享歌单</Text>
      )}
    </Page>
  );
}

function SharedPreview({
  navigation,
  route,
}: StackScreenProps<Routes, 'SharedPreview'>) {
  const playback = usePlayback();
  const { id, inviteCode } = route.params;
  const [previewState, setPreviewState] = useState<{ id: string; data: Preview } | null>(null);
  const preview = previewState?.id === id ? previewState.data : null;
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [localId, setLocalId] = useState<string>();
  const [localRole, setLocalRole] = useState<LocalPlaylist['shareRole']>();
  const [loggedIn, setLoggedIn] = useState(() => !!readBBPlayerSession());
  const [refreshing, setRefreshing] = useState(false);
  const action = useRef<AbortController | null>(null);
  useFocusEffect(
    useCallback(() => {
      let previousToken = readBBPlayerSession()?.token;
      const updateMembership = () => {
        const session = readBBPlayerSession();
        if (session?.token !== previousToken) {
          previousToken = session?.token;
          action.current?.abort();
          action.current = null;
          setBusy(false);
          setError('账号已切换，请重新操作');
        }
        const existing = session
          ? readPlaylists().find(
              list => list.shareId === id && list.shareAccountId === session.account.id,
            )
          : undefined;
        setLoggedIn(!!session);
        setLocalId(existing?.id);
        setLocalRole(existing?.shareRole);
      };
      updateMembership();
      return subscribePlaylists(updateMembership);
    }, [id]),
  );
  useEffect(() => {
    const controller = new AbortController();
    if (action.current?.signal.aborted) {
      action.current = null;
      setBusy(false);
    }
    setLoading(true);
    setError('');
    getSharedPreview(id, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setPreviewState({ id, data: result });
      })
      .catch(cause => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : '获取歌单失败');
      })
      .finally(() => {
        if (!controller.signal.aborted) { setLoading(false); setRefreshing(false); }
      });
    return () => {
      controller.abort();
      action.current?.abort();
    };
  }, [id, retry]);
  const tracks =
    preview?.tracks.map(track => ({
      bvid: track.bilibili_bvid,
      title: track.title,
      author: track.artist_name || '未知作者',
      ...(track.cover_url ? { pic: track.cover_url } : {}),
      ...(track.duration !== undefined ? { duration: track.duration } : {}),
      ...(track.bilibili_cid &&
      Number.isSafeInteger(Number(track.bilibili_cid)) &&
      Number(track.bilibili_cid) > 0
        ? { cid: Number(track.bilibili_cid) }
        : {}),
    })) ?? [];
  function join() {
    if (busy || action.current) return;
    const session = readBBPlayerSession();
    if (!session) {
      setError('请先登录 BBPlayer 账号');
      return;
    }
    const controller = new AbortController();
    action.current = controller;
    setBusy(true);
    setError('');
    (async () => {
      const existing = readPlaylists().find(
        item =>
          item.shareId === id && item.shareAccountId === session.account.id,
      );
      const since = existing ? sharedPullCursor(existing) : 0;
      const snapshot = existing ? JSON.stringify(existing) : null;
      const membership = await subscribeShared(
        id,
        inviteCode,
        session.token,
        controller.signal,
      );
      const changes = await getSharedChanges(
        id,
        session.token,
        controller.signal,
        since,
      );
      if (changes.has_more) throw new Error('共享歌单尚未完整加载，请重试');
      if (
        !Number.isSafeInteger(changes.server_time) ||
        changes.server_time < since
      )
        throw new Error('共享歌单同步时间无效，请重试');
      if (
        controller.signal.aborted ||
        readBBPlayerSession()?.token !== session.token
      )
        return;
      let playlistId = `shared:${session.account.id}:${id}`;
      const playlist = {
        id: playlistId,
        title:
          changes.metadata?.title ??
          existing?.title ??
          preview?.playlist.title ??
          '共享歌单',
        description: changes.metadata?.description !== undefined ? changes.metadata.description ?? '' : existing?.description ?? preview?.playlist.description ?? '',
        coverUrl: changes.metadata?.cover_url !== undefined ? changes.metadata.cover_url ?? '' : existing?.coverUrl ?? preview?.playlist.cover_url ?? '',
        isPinned: existing?.isPinned,
        updatedAt: existing?.updatedAt,
        tracks: sharedVideos(changes, since ? existing?.tracks : []),
        shareId: id,
        shareRole: membership.role,
        shareAccountId: session.account.id,
        shareUpdatedAt: changes.server_time,
      };
      updatePlaylists(previous => {
        const existing = previous.find(
          item =>
            item.shareId === id && item.shareAccountId === session.account.id,
        );
        if ((existing ? JSON.stringify(existing) : null) !== snapshot)
          throw new Error('本地歌单在同步期间发生变化，请重试');
        if (existing) playlistId = existing.id;
        return [
          ...previous.filter(item => item.id !== playlistId),
          { ...playlist, id: playlistId },
        ];
      });
      setLocalId(playlistId);
      setLocalRole(membership.role);
      if (inviteCode && membership.role === 'subscriber')
        setError('邀请码无效或已失效，当前仍为只读订阅。');
    })()
      .catch(cause => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : '订阅失败');
      })
      .finally(() => {
        if (action.current === controller) action.current = null;
        if (!controller.signal.aborted) setBusy(false);
      });
  }
  return (
    <Page maxWidth={MAX_WIDTH.content} refreshControl={<RefreshControl enabled={!busy} refreshing={refreshing} onRefresh={() => { if (!refreshing && !busy) { setRefreshing(true); setRetry(value => value + 1); } }} />}>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text numberOfLines={1} style={styles.playlistToolbarTitle}>
          {preview?.playlist.title ?? '共享歌单'}
        </Text>
      </View>
      {loading ? <ActivityIndicator accessibilityLabel="加载共享歌单" /> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {!preview && !loading ? (
        <PaperButton onPress={() => setRetry(value => value + 1)}>
          重试
        </PaperButton>
      ) : null}
      {preview ? (
        <>
          <View style={styles.playlistHero}>
            {preview.playlist.cover_url ? (
              <Image
                source={{
                  uri: preview.playlist.cover_url.startsWith('//')
                    ? `https:${preview.playlist.cover_url}`
                    : preview.playlist.cover_url,
                  headers: mediaHeaders,
                }}
                style={styles.playlistCover}
              />
            ) : (
              <View
                style={[styles.playlistCover, styles.playlistCoverFallback]}
              >
                <Text style={styles.playlistCoverText}>
                  {preview.playlist.title.charAt(0) || '♫'}
                </Text>
              </View>
            )}
            <View style={styles.listText}>
              <Text style={styles.playlistTitle}>{preview.playlist.title}</Text>
              <Text style={styles.body}>
                {preview.playlist.track_count} 首歌曲
              </Text>
              {preview.owner ? (
                <View style={styles.sharedOwner}>
                  {preview.owner.avatar_url ? (
                    <Image
                      source={{ uri: preview.owner.avatar_url }}
                      style={styles.sharedOwnerAvatar}
                    />
                  ) : null}
                  <Text style={styles.body}>{preview.owner.name}</Text>
                </View>
              ) : null}
            </View>
          </View>
          <View style={styles.playlistActions}>
            {localId && localRole === 'subscriber' && inviteCode ? (
              <PaperButton mode="contained" icon="account-arrow-up" loading={busy} disabled={busy} onPress={join}>
                升级为协作者
              </PaperButton>
            ) : null}
            {localId ? (
              <PaperButton
                mode="contained"
                onPress={() => navigation.navigate('Playlist', { id: localId })}
              >
                已订阅，前往查看
              </PaperButton>
            ) : (
              <PaperButton
                mode="contained"
                loading={busy}
                disabled={busy}
                onPress={join}
              >
                {inviteCode ? '加入协作并同步' : '订阅共享歌单'}
              </PaperButton>
            )}
            {localId ? (
              <PaperButton mode="outlined" disabled={busy} onPress={join}>
                刷新
              </PaperButton>
            ) : null}
          </View>
          {localId && localRole === 'subscriber' && inviteCode ? (
            <Text style={styles.sharedHint}>升级后你将可以添加、删除和排序曲目。</Text>
          ) : !localId ? (
            <Text style={styles.sharedHint}>
              {inviteCode
                ? '加入后将同步歌单，可根据身份查看或编辑。'
                : '订阅后可查看歌单内容。'}
            </Text>
          ) : null}
          {!loggedIn ? (
            <PaperButton onPress={() => navigation.navigate('BBAccount')}>
              登录 BBPlayer 账号
            </PaperButton>
          ) : null}
          {preview.playlist.description ? (
            <Text style={styles.body}>{preview.playlist.description}</Text>
          ) : null}
          {preview.playlist.track_count > preview.preview_limit ? (
            <Text style={styles.body}>
              仅展示前 {preview.preview_limit} 首，订阅后可拉取完整曲目。
            </Text>
          ) : null}
          {tracks.map((track, index) => (
            <Pressable
              key={`${track.bvid}:${track.cid ?? ''}:${index}`}
              accessibilityRole="button"
              style={styles.searchResultRow}
              onPress={() => playback.playAddedTrack({ ...track, queueCid: track.cid })}
            >
              <Text style={styles.searchResultIndex}>{index + 1}</Text>
              {track.pic ? (
                <Image
                  source={{
                    uri: track.pic.startsWith('//')
                      ? `https:${track.pic}`
                      : track.pic,
                    headers: mediaHeaders,
                  }}
                  style={styles.listArtwork}
                />
              ) : (
                <View style={styles.listArtwork}>
                  <Text style={styles.artworkSymbol}>♫</Text>
                </View>
              )}
              <View style={styles.listText}>
                <Text numberOfLines={2} style={styles.label}>
                  {track.title}
                </Text>
                <Text style={styles.body}>{track.author}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
          {!tracks.length ? (
            <Text style={styles.emptyText}>暂无歌曲</Text>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}

function BackupPage({ navigation }: StackScreenProps<Routes, 'Backup'>) {
  const playback = usePlayback();
  const [pending, setPending] = useState<PendingBackup | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [baseUrl, setBaseUrl] = useState(
    () => storage.getString('webdav_backup_url') ?? '',
  );
  const [username, setUsername] = useState(
    () => storage.getString('webdav_backup_username') ?? '',
  );
  const [directory, setDirectory] = useState(
    () => storage.getString('webdav_backup_directory') ?? '/BBPlayer',
  );
  const [password, setPassword] = useState('');
  const [cloudEntries, setCloudEntries] = useState<WebDavEntry[] | null>(null);
  const cloud = () =>
    createCloudBackup({ baseUrl, username, directory }, password, storage, {
      encode: value => Uint8Array.from(Buffer.from(value, 'utf8')).buffer,
      decode: value => Buffer.from(value).toString('utf8'),
    }, prepareBackupCovers);
  const saveConfig = () => {
    storage.set('webdav_backup_url', baseUrl.trim());
    storage.set('webdav_backup_username', username.trim());
    storage.set('webdav_backup_directory', normalizeDirectory(directory));
  };
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
    } catch (cause) {
      if (
        !isErrorWithCode(cause) ||
        cause.code !== errorCodes.OPERATION_CANCELED
      )
        setError(cause instanceof Error ? cause.message : '备份操作失败');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <Title>数据与备份</Title>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          onPress={() => navigation.goBack()}
          style={styles.playerIconButton}
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>数据与备份</Text>
      </View>
      {busy ? <ActivityIndicator accessibilityLabel="正在处理备份" /> : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {message}
        </Text>
      ) : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Text style={styles.settingsSection}>本地备份</Text>
      <Text style={styles.body}>
        备份包含歌单、收藏、历史、歌词和播放设置，不包含账号凭据或下载音频。
      </Text>
      <View style={styles.backupActions}>
        <PaperButton
          mode="outlined"
          disabled={busy}
          onPress={() => {
            void run(async () => {
              playback.checkpointPlayback();
              await exportLocalBackup();
              setMessage('备份已保存');
            });
          }}
        >
          导出数据
        </PaperButton>
        <PaperButton
          mode="outlined"
          disabled={busy}
          onPress={() => {
            void run(async () => {
              setPending(null);
              setPending(await pickLocalBackup());
            });
          }}
        >
          导入数据
        </PaperButton>
      </View>
      <Text style={styles.body}>
        支持小程序备份和原版 v2 备份。原版数据会合并到现有数据。
      </Text>
      <Text style={styles.settingsSection}>WebDAV</Text>
      <View style={styles.accountForm}>
        <Text style={styles.body}>服务器地址</Text>
        <TextInput
          accessibilityLabel="WebDAV 服务器地址"
          placeholder="https://example.com/dav"
          style={styles.input}
          value={baseUrl}
          onChangeText={setBaseUrl}
          autoCapitalize="none"
        />
        <Text style={styles.body}>用户名</Text>
        <TextInput
          accessibilityLabel="WebDAV 用户名"
          placeholder="用户名"
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        <Text style={styles.body}>密码</Text>
        <TextInput
          accessibilityLabel="WebDAV 密码"
          placeholder="密码"
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />
        <Text style={styles.body}>备份目录</Text>
        <TextInput
          accessibilityLabel="WebDAV 备份目录"
          placeholder="备份目录"
          style={styles.input}
          value={directory}
          onChangeText={setDirectory}
          autoCapitalize="none"
        />
        <Text style={styles.body}>
          密码仅保留在当前页面，重新打开后需再次输入。
        </Text>
        <View style={styles.backupActions}>
          <PaperButton
            mode="outlined"
            disabled={busy}
            onPress={() => {
              void run(async () => {
                await cloud().check();
                saveConfig();
                setMessage('WebDAV 连接成功');
              });
            }}
          >
            测试并保存
          </PaperButton>
          <PaperButton
            mode="contained"
            disabled={busy}
            onPress={() => {
              void run(async () => {
                playback.checkpointPlayback();
                const client = cloud();
                await client.upload();
                saveConfig();
                setMessage('云端备份完成');
                try {
                  setCloudEntries(await client.list());
                } catch {
                  setError('备份已上传，但刷新云端列表失败');
                }
              });
            }}
          >
            立即备份
          </PaperButton>
        </View>
      </View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>云端备份</Text>
        <PaperButton
          disabled={busy}
          onPress={() => {
            void run(async () => {
              setCloudEntries(await cloud().list());
            });
          }}
        >
          刷新
        </PaperButton>
      </View>
      {cloudEntries?.length === 0 ? (
        <Text style={styles.emptyText}>暂无云端备份</Text>
      ) : null}
      {cloudEntries?.map(entry => (
        <Pressable
          key={entry.path}
          accessibilityRole="button"
          disabled={busy}
          style={styles.settingsItem}
          onPress={() => {
            void run(async () => {
              setPending(null);
              setPending(await cloud().read(entry));
            });
          }}
        >
          <View style={styles.listText}>
            <Text style={styles.label}>{entry.name}</Text>
            <Text style={styles.body}>
              {entry.lastModified?.toLocaleString() ?? '时间未知'} ·{' '}
              {entry.size} 字节
            </Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
      <Portal>
        <Dialog visible={pending !== null} onDismiss={() => setPending(null)}>
          <Dialog.Title>恢复备份</Dialog.Title>
          <Dialog.Content>
            <ScrollView style={styles.dialogList}>
              {pending ? (
                <>
                  <Text style={styles.body}>
                    备份时间：{pending.data.exportedAt}
                  </Text>
                  {pending.kind === 'current' ? (
                    <Text style={styles.body}>
                      包含 {Object.keys(pending.data.values).length}{' '}
                      项数据。恢复将替换现有歌单、收藏、历史、歌词和设置。
                    </Text>
                  ) : (
                    <Text style={styles.body}>
                      将合并 {pending.data.playlists.length} 个歌单和{' '}
                      {pending.data.history.length} 条播放记录；其中{' '}
                      {pending.data.snapshotPlaylists}{' '}
                      个远程或旧版动态歌单导入为静态快照；恢复{' '}
                      {pending.data.dynamicPlaylists} 个动态合并关系，跳过{' '}
                      {pending.data.skippedDynamicSources}{' '}
                      个无效源引用。同编号的已导入原版歌单会被替换。
                      {pending.data.skippedTracks} 个非 B 站或无效曲目、
                      {pending.data.skippedHistory} 条无法定位分 P
                      的记录不会导入。原版账号、分享同步信息和本地音频文件不会导入。
                    </Text>
                  )}
                  <Text style={styles.body}>恢复会清除尚未同步的共享歌单编辑；已经发出的同步请求可能已在服务器生效。</Text>
                </>
              ) : null}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setPending(null)}>取消</PaperButton>
            <PaperButton
              disabled={busy}
              onPress={() => {
                if (!pending || busy) return;
                try {
                  sharedSyncPaused = true;
                  playback.prepareBackupRestore();
                  if (pending.kind === 'current')
                    applyLocalBackup(pending.data);
                  else applyOriginalBackup(storage, pending.data);
                  setPending(null);
                  setError('');
                  setMessage(
                    '恢复完成，播放已暂停；请重新打开小程序以刷新所有页面。',
                  );
                } catch (cause) {
                  setError(cause instanceof Error ? cause.message : '恢复失败');
                } finally {
                  sharedSyncPaused = false;
                }
              }}
            >
              确认恢复
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function Downloads({ navigation, route }: StackScreenProps<Routes, 'Downloads'>) {
  const readTasks = () => downloads.snapshot().map(task => {
    const exact = { ...task.video, cid: task.part.cid };
    const resolved = resolveTrackMetadata(exact);

    return { ...task, video: task.part.page === 1 && resolved === exact ? resolveTrackMetadata({ ...task.video, cid: undefined }) : resolved };
  });

  const [tasks, setTasks] = useState(readTasks);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (route.params?.notice) {
      setError(route.params.notice);
      navigation.setParams({ notice: undefined });
    }
  }, [route.params?.notice, navigation]);
  const [selectMode, setSelectMode] = useState(false);
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [menuTask, setMenuTask] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [exportItems, setExportItems] = useState<typeof tasks | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [exportResult, setExportResult] = useState('');
  const [embedExportLyrics, setEmbedExportLyrics] = useState(false);
  const [convertExportLyrics, setConvertExportLyrics] = useState(false);
  const [cropExportCover, setCropExportCover] = useState(false);
  const [exportFilenamePattern, setExportFilenamePattern] = useState('{name}');
  const exportRequest = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    if (exportItems) {
      setExportFilenamePattern('{name}');
      setEmbedExportLyrics(false);
      setConvertExportLyrics(false);
    }
  }, [exportItems]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      exportRequest.current?.abort();
    };
  }, []);
  useEffect(() => {
    const refresh = () => setTasks(readTasks());
    const unsubscribe = downloads.subscribe(refresh);
    const listener = storage.addOnValueChangedListener(key => {
      if (key.startsWith('track.metadata.')) refresh();
    });

    return () => { unsubscribe(); listener.remove(); };
  }, []);
  const labels = {
    queued: '等待下载',
    downloading: '正在下载',
    completed: '下载完成',
    failed: '下载失败',
    stopped: '已停止',
  };
  const completed = tasks.filter(task => task.state === 'completed');
  const queue = downloadQueue(tasks);
  const play = (index: number) => {
    const task = completed[index];
    if (task)
      navigation.navigate('Player', {
        video: task.video,
        cid: task.part.cid,
        offline: true,
        queue,
      });
  };
  const toggle = (id: string) =>
    setSelection(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const removeTasks = async () => {
    if (removing || !confirm) return;
    setRemoving(true);
    const ids = confirm === 'batch' ? [...selection] : [confirm];
    const results = await Promise.allSettled(
      ids.map(id => downloads.remove(id)),
    );
    const failures = results.filter(
      result => result.status === 'rejected',
    ).length;
    setConfirm(null);
    setSelection(new Set());
    setSelectMode(false);
    setRemoving(false);
    setError(
      failures ? `${failures} 项删除失败，请停止正在下载的任务后重试` : '',
    );
  };
  const startExport = async () => {
    if (!exportItems?.length || exportRequest.current) return;
    const controller = new AbortController();
    exportRequest.current = controller;
    setExporting(true);
    setExportResult('');
    setExportProgress('正在准备');
    try {
      const result = await exportDownloadFiles(
        exportItems,
        controller.signal,
        (current, total) => {
          if (mounted.current)
            setExportProgress(`正在导出 ${current}/${total}`);
        },
        { embedLyrics: embedExportLyrics, convertToLrc: convertExportLyrics, cropCoverArt: cropExportCover, filenamePattern: exportFilenamePattern },
      );
      if (!mounted.current) return;
      setExportResult(
        `${result.cancelled ? '已取消，' : ''}成功导出 ${result.succeeded} 首${result.failures.length ? `，失败 ${result.failures.length} 首：${result.failures.join('；')}` : ''}`,
      );
    } catch (cause) {
      if (mounted.current)
        setExportResult(cause instanceof Error ? cause.message : '导出失败');
    } finally {
      if (exportRequest.current === controller) {
        exportRequest.current = null;
        if (mounted.current) setExporting(false);
      }
    }
  };
  return (
    <Page maxWidth={MAX_WIDTH.content}>
      <Title>下载任务</Title>
      <View style={styles.playlistToolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回"
          style={styles.playerIconButton}
          onPress={() =>
            selectMode
              ? (setSelectMode(false), setSelection(new Set()))
              : navigation.goBack()
          }
        >
          <Text style={styles.playerIcon}>‹</Text>
        </Pressable>
        <Text style={styles.playlistToolbarTitle}>
          {selectMode ? `已选择 ${selection.size} 项` : '下载任务'}
        </Text>
        {tasks.length ? (
          <PaperButton
            onPress={() => {
              setSelectMode(value => !value);
              setSelection(new Set());
            }}
          >
            {selectMode ? '取消' : '管理'}
          </PaperButton>
        ) : null}
      </View>
      <View style={styles.downloadHeader}>
        <Text style={styles.body}>总共 {tasks.length} 个任务</Text>
        <PaperButton
          mode="outlined"
          disabled={
            !tasks.some(
              task => task.state === 'failed' || task.state === 'stopped',
            )
          }
          onPress={() => downloads.retryAll()}
        >
          重试失败
        </PaperButton>
      </View>
      {completed.length ? (
        <PaperButton mode="contained-tonal" icon="play" onPress={() => play(0)}>
          播放全部已下载
        </PaperButton>
      ) : null}
      {completed.length && !selectMode ? (
        <PaperButton
          onPress={() => {
            setExportResult('');
            setExportItems(completed);
          }}
        >
          导出全部已下载
        </PaperButton>
      ) : null}
      {selectMode ? (
        <View style={styles.playlistSelectionActions}>
          <PaperButton
            onPress={() =>
              setSelection(
                new Set(
                  tasks
                    .filter(task => task.state !== 'downloading')
                    .map(task => task.id),
                ),
              )
            }
          >
            全选可删除任务
          </PaperButton>
          <PaperButton
            disabled={!selection.size}
            onPress={() => setConfirm('batch')}
          >
            删除选中（{selection.size}）
          </PaperButton>
          <PaperButton
            disabled={
              !tasks.some(
                task => selection.has(task.id) && task.state === 'completed',
              )
            }
            onPress={() => {
              setExportResult('');
              setExportItems(
                tasks.filter(
                  task => selection.has(task.id) && task.state === 'completed',
                ),
              );
            }}
          >
            导出选中
          </PaperButton>
        </View>
      ) : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {!tasks.length ? (
        <Text style={styles.emptyText}>暂无下载任务</Text>
      ) : null}
      {tasks.map(task => {
        const progress =
          task.total > 0
            ? Math.max(0, Math.min(1, task.bytes / task.total))
            : 0;
        return (
          <View key={task.id} style={styles.downloadTask}>
            <View style={styles.downloadTaskRow}>
              {selectMode && task.state !== 'downloading' ? (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selection.has(task.id) }}
                  onPress={() => toggle(task.id)}
                >
                  <Text style={styles.playlistCheckbox}>
                    {selection.has(task.id) ? '☑' : '□'}
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                disabled={task.state !== 'completed' || selectMode}
                style={styles.listText}
                onPress={() =>
                  play(completed.findIndex(item => item.id === task.id))
                }
              >
                <Text numberOfLines={2} style={styles.label}>
                  {task.video.title} · P{task.part.page} {task.part.part}
                </Text>
                <Text style={styles.body}>
                  {labels[task.state]}
                  {task.total > 0 ? ` · ${Math.floor(progress * 100)}%` : ''}
                  {task.error ? ` · ${task.error}` : ''}
                </Text>
              </Pressable>
              {!selectMode ? (
                <Menu
                  visible={menuTask === task.id}
                  onDismiss={() => setMenuTask(null)}
                  anchor={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${task.video.title}的下载操作`}
                      style={styles.playerIconButton}
                      onPress={() => setMenuTask(task.id)}
                    >
                      <Text style={styles.playerIcon}>⋮</Text>
                    </Pressable>
                  }
                >
                  {task.state === 'completed' ? (
                    <Menu.Item
                      title="播放"
                      onPress={() => {
                        setMenuTask(null);
                        play(completed.findIndex(item => item.id === task.id));
                      }}
                    />
                  ) : null}
                  {task.state === 'completed' ? (
                    <Menu.Item
                      title="导出"
                      onPress={() => {
                        setMenuTask(null);
                        setExportResult('');
                        setExportItems([task]);
                      }}
                    />
                  ) : null}
                  {task.state === 'queued' || task.state === 'downloading' ? (
                    <Menu.Item
                      title="停止下载"
                      onPress={() => {
                        setMenuTask(null);
                        downloads.stop(task.id);
                      }}
                    />
                  ) : null}
                  {task.state === 'failed' || task.state === 'stopped' ? (
                    <Menu.Item
                      title="重新下载"
                      onPress={() => {
                        setMenuTask(null);
                        try {
                          downloads.enqueue(task.video, task.part);
                        } catch (cause) {
                          setError(
                            cause instanceof Error
                              ? cause.message
                              : '重新下载失败',
                          );
                        }
                      }}
                    />
                  ) : null}
                  {task.state !== 'downloading' ? (
                    <Menu.Item
                      title="删除"
                      onPress={() => {
                        setMenuTask(null);
                        setConfirm(task.id);
                      }}
                    />
                  ) : null}
                </Menu>
              ) : null}
            </View>
            {task.state === 'downloading' && task.total > 0 ? (
              <ProgressBar
                progress={progress}
                color="#684683"
                style={styles.downloadProgress}
              />
            ) : null}
          </View>
        );
      })}
      <Portal>
        <Dialog
          visible={exportItems !== null}
          dismissable={!exporting}
          onDismiss={() => setExportItems(null)}
        >
          <Dialog.Title>导出下载</Dialog.Title>
          <Dialog.Content>
            <Text>
              {exportResult ||
                `将导出 ${exportItems?.length ?? 0} 首音频；系统会逐首询问保存位置。`}
            </Text>
            {!exporting && !exportResult ? (
              <>
                <Text style={styles.body}>文件名模板</Text>
                <TextInput
                  accessibilityLabel="文件名模板"
                  value={exportFilenamePattern}
                  onChangeText={setExportFilenamePattern}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.input}
                />
                <Text style={styles.body}>
                  {'可用变量：{name}、{artist}、{id}、{bvid}、{cid}'}
                </Text>
                <Text style={styles.body}>
                  {exportFilenamePattern.trim() && !exportPatternHasVariable(exportFilenamePattern)
                    ? '未包含变量，将使用默认模板 {name}'
                    : exportItems?.[0] ? `预览：${exportFileName(exportItems[0], exportFilenamePattern)}` : ''}
                </Text>
                <View style={styles.playlistToolbar}>
                  <Text style={styles.body}>裁剪封面为正方形</Text>
                  <Switch accessibilityLabel="裁剪封面为正方形" value={cropExportCover} onValueChange={setCropExportCover} />
                </View>
                <View style={styles.playlistToolbar}>
                  <Text style={styles.body}>嵌入已缓存歌词</Text>
                  <Switch accessibilityLabel="嵌入已缓存歌词" value={embedExportLyrics} onValueChange={setEmbedExportLyrics} />
                </View>
                {embedExportLyrics ? (
                  <View style={styles.playlistToolbar}>
                    <Text style={styles.body}>转换为标准 LRC</Text>
                    <Switch accessibilityLabel="转换为标准 LRC" value={convertExportLyrics} onValueChange={setConvertExportLyrics} />
                  </View>
                ) : null}
              </>
            ) : null}
            {exporting ? (
              <>
                <ActivityIndicator />
                <Text style={styles.body}>{exportProgress}</Text>
              </>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            {exporting ? (
              <PaperButton onPress={() => exportRequest.current?.abort()}>
                停止后续导出
              </PaperButton>
            ) : (
              <>
                <PaperButton onPress={() => setExportItems(null)}>
                  {exportResult ? '关闭' : '取消'}
                </PaperButton>
                {!exportResult ? (
                  <PaperButton onPress={() => void startExport()}>
                    开始导出
                  </PaperButton>
                ) : null}
              </>
            )}
          </Dialog.Actions>
        </Dialog>
        <Dialog
          visible={confirm !== null}
          dismissable={!removing}
          onDismiss={() => setConfirm(null)}
        >
          <Dialog.Title>删除下载</Dialog.Title>
          <Dialog.Content>
            <Text>
              {confirm === 'batch'
                ? `确定删除选中的 ${selection.size} 项及本地文件？`
                : '确定删除下载任务及本地文件？'}
            </Text>
            {removing ? <ActivityIndicator /> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <PaperButton disabled={removing} onPress={() => setConfirm(null)}>
              取消
            </PaperButton>
            <PaperButton
              disabled={removing}
              onPress={() => {
                void removeTasks();
              }}
            >
              删除
            </PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Page>
  );
}

function Library({ navigation }: StackScreenProps<Routes, 'Library'>) {
  const [items, setItems] = useState(readPlaylists);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  useFocusEffect(
    useCallback(() => {
      setItems(readPlaylists());
    }, []),
  );
  function create() {
    const title = name.trim();
    if (!title) {
      setError('请输入歌单名称');
      return;
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      setItems(
        updatePlaylists(previous => [...previous, { id, title, tracks: [] }]),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '保存歌单失败');
      return;
    }
    setName('');
    setError('');
  }
  return (
    <Page>
      <Title>本地歌单</Title>
      <Button label="返回" onPress={() => navigation.goBack()} />
      <TextInput
        accessibilityLabel="歌单名称"
        placeholder="歌单名称"
        style={styles.input}
        value={name}
        onChangeText={setName}
        onSubmitEditing={create}
      />
      <Button label="创建歌单" onPress={create} />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {items.length ? (
        items.map(item => (
          <Button
            key={item.id}
            label={`${item.title} · ${item.tracks.length} 首${item.isPinned ? ' · 置顶' : ''}`}
            onPress={() => navigation.navigate('Playlist', { id: item.id })}
          />
        ))
      ) : (
        <Text style={styles.body}>暂无歌单</Text>
      )}
    </Page>
  );
}

const playlistRowHeight = 68 + StyleSheet.hairlineWidth;
function PlaylistDragHandle({
  position,
  title,
  count,
  onStart,
  onUpdate,
  onEnd,
  onMove,
}: {
  position: number;
  title: string;
  count: number;
  onStart: (position: number, translation: number) => void;
  onUpdate: (translation: number) => void;
  onEnd: () => void;
  onMove: (from: number, to: number) => void;
}) {
  const active = useRef(false);
  const { colors } = usePaperTheme();
  const gesture = usePanGesture({
    activateAfterLongPress: 200,
    runOnJS: true,
    onActivate: event => {
      active.current = true;
      onStart(position, event.translationY);
    },
    onUpdate: event => {
      if (active.current) onUpdate(event.translationY);
    },
    onFinalize: () => {
      if (active.current) {
        active.current = false;
        onEnd();
      }
    },
  });
  return (
    <GestureDetector gesture={gesture}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`调整 ${title} 的顺序`}
        accessibilityHint="长按拖动，或使用辅助功能上下调整"
        accessibilityActions={[
          { name: 'increment', label: '下移' },
          { name: 'decrement', label: '上移' },
        ]}
        onAccessibilityAction={event => {
          const next =
            position + (event.nativeEvent.actionName === 'increment' ? 1 : -1);
          if (next >= 0 && next < count) onMove(position, next);
        }}
        style={styles.playerIconButton}
      >
        <PaperIcon source="drag-vertical" size={20} color={colors.onSurfaceVariant} />
      </View>
    </GestureDetector>
  );
}

/** 播放器和歌单共用的歌曲信息编辑窗口。 */
function TrackMetadataDialog({ track, cid, firstPart = false, firstCid, onClose, onSaved }: {
  track: VideoResult;
  cid?: number;
  firstPart?: boolean;
  firstCid?: number;
  onClose: () => void;
  onSaved: (title: string, cover: string | null) => void;
}) {
  const [title, setTitle] = useState(track.title);
  const [cover, setCover] = useState(track.pic ?? '');
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);

  return <Portal><Dialog visible dismissable={!picking} onDismiss={() => { if (!picking) onClose(); }}>
    <Dialog.Title>编辑歌曲信息</Dialog.Title>
    <Dialog.Content>
      <TextInput accessibilityLabel="歌曲标题" value={title} onChangeText={setTitle} placeholder="标题" autoCorrect={false} style={styles.input} />
      <TextInput accessibilityLabel="歌曲封面地址" value={cover} onChangeText={setCover} placeholder="封面地址" autoCapitalize="none" autoCorrect={false} style={styles.input} />
      <PaperButton disabled={picking} loading={picking} onPress={() => {
        setPicking(true);
        setError('');
        void (async () => {
          const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });

          if (result.didCancel) return;
          if (result.errorCode) throw new Error(result.errorMessage || '选择图片失败');
          const image = result.assets?.[0];
          if (!image?.uri) throw new Error('未获取到图片');
          const directory = `${FS.DocumentDirectoryPath}/${appConfig.appid}/track-covers`;
          await FS.mkdir(directory);
          const extension = image.type === 'image/png' ? 'png' : 'jpg';
          const target = `${directory}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
          await FS.copyFile(image.uri.replace(/^file:\/\//, ''), target);
          setCover(`file://${target}`);
        })().catch(cause => setError(cause instanceof Error ? cause.message : '选择图片失败')).finally(() => setPicking(false));
      }}>从相册选择封面</PaperButton>
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
    </Dialog.Content>
    <Dialog.Actions>
      <PaperButton disabled={picking} onPress={onClose}>取消</PaperButton>
      <PaperButton disabled={picking} onPress={() => {
        const normalized = title.trim();
        if (!normalized) { setError('标题不能为空'); return; }
        const nextCover = cover.trim() || null;
        try {
          const previous = readTrackMetadata(track.bvid, cid);
          const metadata = { title: normalized, cover: nextCover, source: previous?.source ?? { title: track.title, cover: track.pic ?? null } };
          saveTrackMetadata(track.bvid, cid, metadata);
          if (cid !== undefined && firstPart) saveTrackMetadata(track.bvid, undefined, metadata);
          if (cid === undefined && firstCid !== undefined) saveTrackMetadata(track.bvid, firstCid, metadata);
          onSaved(normalized, nextCover);
          onClose();
        } catch (cause) { setError(cause instanceof Error ? cause.message : '保存失败'); }
      }}>确定</PaperButton>
    </Dialog.Actions>
  </Dialog></Portal>;
}

function LocalPlaylistArtwork({ track, task }: { track: VideoResult; task?: ReturnType<typeof downloads.snapshot>[number] }) {
  const [cached, setCached] = useState<{ id: string; uri: string }>();
  useEffect(() => {
    let active = true;
    let generation = 0;
    const load = () => {
      const request = ++generation;
      if (!task || task.state !== 'completed') {
        setCached(undefined);
        return;
      }
      void getCachedCoverUri(task.video, task.part)
        .then(uri => { if (active && request === generation) setCached(uri ? { id: task.id, uri } : undefined); })
        .catch(() => { if (active && request === generation) setCached(undefined); });
    };
    setCached(undefined);
    load();
    const unsubscribe = subscribeCachedCovers(load);
    return () => { active = false; unsubscribe(); };
  }, [task?.id, task?.state]);
  const cachedUri = task?.state === 'completed' && cached?.id === task.id ? cached.uri : undefined;
  const uri = cachedUri ?? (track.pic?.startsWith('//') ? `https:${track.pic}` : track.pic);
  return <SourceArtwork id={track.cid ? `${track.bvid}:${track.cid}` : track.bvid} title={track.title} cover={uri} size={48} />;
}

function Playlist({ navigation, route }: StackScreenProps<Routes, 'Playlist'>) {
  const isOffline = isActuallyOffline(useNetInfo());
  const { isTwoPane } = useResponsiveLayout();
  const sheetTheme = usePaperTheme();
  const sheetColors = sheetTheme.colors;
  const dark = useColorScheme() === 'dark';
  const [playlistDownloads, setPlaylistDownloads] = useState(() => downloads.snapshot());
  useEffect(() => downloads.subscribe(() => setPlaylistDownloads(downloads.snapshot())), []);
  const [items, setItems] = useState(readPlaylists);
  const [playlistSession, setPlaylistSession] = useState(readBBPlayerSession);
  useEffect(() => {
    const listener = storage.addOnValueChangedListener(key => {
      if (key === 'bbplayer.session') {
        setPlaylistSession(readBBPlayerSession());
        setItems(readPlaylists());
      }
    });
    return () => listener.remove();
  }, []);
  const playback = usePlayback();
  const source = items.find(entry => entry.id === route.params.id);
  const pureWhitePlaylist = usePureWhiteBackground();
  const playlistColors = usePlaylistColors(source?.coverUrl, sheetTheme.dark, sheetColors.background, pureWhitePlaylist);
  useNowPlayingBar(playlistColors.nowPlayingBarColor);
  const multiPageId =
    source?.remoteSource?.type === 'multi_page'
      ? source.remoteSource.id
      : Number(
          /^bilibili:multi_page:([1-9]\d*)$/.exec(route.params.id)?.[1] ?? 0,
        );
  const multiPageBvid =
    multiPageId > 0 &&
    multiPageId < 2251799813685248 &&
    Number.isSafeInteger(multiPageId)
      ? avToBv(BigInt(multiPageId))
      : undefined;
  const lastHistory = useVideoHistory(multiPageBvid);
  useEffect(() => subscribePlaylists(() => setItems(readPlaylists())), []);
  const [headerMembers, setHeaderMembers] = useState<import('./features/playlist/local/PlaylistHeader').SharedPlaylistMember[]>([]);
  useEffect(() => {
    setHeaderMembers([]);
    if (!source?.shareId || source.shareRole === 'subscriber' || !playlistSession || source.shareAccountId !== playlistSession.account.id) return;
    const controller = new AbortController();
    getMembers(source.shareId, playlistSession.token, controller.signal).then(result => {
      if (!controller.signal.aborted) setHeaderMembers(result.members.map(member => ({ accountId: member.account_id, name: member.name, role: member.role })));
    }).catch(() => {});
    return () => controller.abort();
  }, [source?.shareId, source?.shareRole, source?.shareAccountId, playlistSession]);
  const [sharedBusy, setSharedBusy] = useState(false);
  const [sharedError, setSharedError] = useState('');
  const sharedOperation = useRef<AbortController | null>(null);
  const [syncProgress, setSyncProgress] = useState('');
  const syncRequest = useRef<AbortController | null>(null);
  const syncCookie = useRef('');
  useEffect(() => () => syncRequest.current?.abort(), [route.params.id]);
  useEffect(() => subscribeBilibiliCookie(() => {
    if (!syncRequest.current || readBilibiliCookie() === syncCookie.current) return;
    syncRequest.current.abort();
    syncRequest.current = null;
    setSyncProgress('');
    setSharedError('B 站账号已切换，请重新同步');
  }), []);
  useEffect(
    () => () => {
      sharedOperation.current?.abort();
    },
    [],
  );
  const item = items.find(entry => entry.id === route.params.id);
  const [name, setName] = useState(item?.title ?? '');
  const [duplicateName, setDuplicateName] = useState('');
  const [playlistDescription, setPlaylistDescription] = useState(item?.description ?? '');
  const [playlistCover, setPlaylistCover] = useState(item?.coverUrl ?? '');
  const [pickingPlaylistCover, setPickingPlaylistCover] = useState(false);
  const [fetchingPlaylistMetadata, setFetchingPlaylistMetadata] = useState(false);
  const metadataRequest = useRef<AbortController | null>(null);
  const [dialog, setDialog] = useState<
    | 'rename'
    | 'duplicate'
    | 'delete'
    | 'sort'
    | 'removeSelected'
    | 'playerPreference'
    | 'refreshFavorite'
    | 'syncOptions'
    | null
  >(null);
  const [pendingPlayback, setPendingPlayback] = useState<VideoResult | null>(null);
  const [expandSync, setExpandSync] = useState(false);
  useEffect(() => {
    if (dialog !== 'rename') {
      metadataRequest.current?.abort();
      metadataRequest.current = null;
      setFetchingPlaylistMetadata(false);
    }
    return () => metadataRequest.current?.abort();
  }, [dialog, route.params.id]);
  const [addingSelected, setAddingSelected] = useState(false);
  const [addingTrack, setAddingTrack] = useState<VideoResult | null>(null);
  const [trackMessage, setTrackMessage] = useState('');
  const singleDownload = useRef<AbortController | null>(null);
  const downloadMounted = useRef(true);
  useEffect(() => {
    downloadMounted.current = true;

    return () => { downloadMounted.current = false; singleDownload.current?.abort(); };
  }, []);
  const [downloadAllConfirm, setDownloadAllConfirm] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncToBilibili, setSyncToBilibili] = useState<{ title: string; bvids: string[] } | null>(null);
  const [trackMenu, setTrackMenu] = useState<{ visible: boolean; track: VideoResult | null; task?: ReturnType<typeof downloads.snapshot>[number] }>({ visible: false, track: null });
  const trackMenuRef = useRef<SourceActionSheetHandle>(null);
  const dismissTrackMenu = useCallback(() => setTrackMenu(previous => ({ ...previous, visible: false })), []);

  const [editingTrack, setEditingTrack] = useState<VideoResult | null>(null);
  const [removingTrack, setRemovingTrack] = useState<VideoResult | null>(null);
  const [query, setQuery] = useState('');
  const [playlistSearch, setPlaylistSearch] = useState(false);
  const searchbarHeight = useSharedValue(0);
  useEffect(() => { searchbarHeight.value = withTiming(playlistSearch ? 72 : 0, { duration: 180 }); }, [playlistSearch, searchbarHeight]);
  const searchbarStyle = useAnimatedStyle(() => ({ height: searchbarHeight.value }));

  const sortKey = `playlist_sort_${route.params.id}`;
  const [sort, setSort] = useState(() =>
    parsePlaylistSortId(storage.getString(sortKey)),
  );
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const editable = item && !item.sourceIds && (!item.shareId ||
      (playlistSession?.account.id === item.shareAccountId &&
        (item.shareRole === 'owner' || item.shareRole === 'editor')));
    if (!editable) {
      setSelectMode(false);
      setSelected(new Set());
      setAddingSelected(false);
      setRemovingTrack(null);
      setDialog(value => value === 'removeSelected' ? null : value);
    }
  }, [item?.id, item?.sourceIds, item?.shareId, item?.shareRole, item?.shareAccountId, playlistSession?.account.id]);
  const [dragTarget, setDragTarget] = useState<number | null>(null);
  const pageRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollToTop = useCallback(() => pageRef.current?.scrollTo({ y: 0, animated: true }), []);
  const handleTitleDoubleTap = useTitleDoubleTap(scrollToTop);
  const scrollOffset = useRef(0);
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const listTop = useRef(0);
  const scrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollDirection = useRef<-1 | 0 | 1>(0);
  const drag = useRef<{
    from: number;
    to: number;
    origin: number;
    translation: number;
    scrollStart: number;
    keys: string[];
  } | null>(null);
  const trackKey = (track: VideoResult) => `${track.bvid}:${track.cid ?? ''}`;
  const stopAutoScroll = () => {
    if (scrollTimer.current) clearInterval(scrollTimer.current);
    scrollTimer.current = null;
    scrollDirection.current = 0;
  };
  useEffect(
    () => () => {
      if (scrollTimer.current) clearInterval(scrollTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (scrollTimer.current) clearInterval(scrollTimer.current);
    scrollTimer.current = null;
    scrollDirection.current = 0;
    drag.current = null;
    setDragTarget(null);
  }, [selectMode, sort.field, query, item?.shareId, isTwoPane]);
  useEffect(() => {
    scrollOffset.current = 0;
  }, [isTwoPane]);
  const moveTrack = (from: number, to: number, expectedKeys?: string[]) => {
    if (item?.shareId) {
      const session = readBBPlayerSession();
      if (
        !session ||
        item.shareAccountId !== session.account.id ||
        (item.shareRole !== 'owner' && item.shareRole !== 'editor') ||
        sharedOperation.current
      )
        return;
      if (
        expectedKeys &&
        (item.tracks.length !== expectedKeys.length ||
          item.tracks.some(
            (track, index) => trackKey(track) !== expectedKeys[index],
          ))
      )
        return;
      const source = item.tracks[from];
      const target = item.tracks[to];
      if (!source || !target || from === to) return;
      const sourceKey =
        source.sharedUniqueKey ??
        `bilibili::${source.bvid}${source.cid ? `::${source.cid}` : ''}`;
      const targetKey =
        target.sharedUniqueKey ??
        `bilibili::${target.bvid}${target.cid ? `::${target.cid}` : ''}`;
      try {
        const placement = from < to ? 'after' : 'before';
        const orderedKeys = moveRelative(item.tracks, sourceKey, targetKey, placement).map(sharedTrackKey);
        queueSharedReorder(session.account.id, item.shareId, sourceKey, targetKey, placement, orderedKeys);
        setItems(readPlaylists());
        setSharedError('');
      } catch (cause) {
        setSharedError(cause instanceof Error ? cause.message : '保存排序失败');
      }
      return;
    }
    try {
    setItems(
      updatePlaylists(previous =>
        previous.map(entry => {
          if (entry.id !== route.params.id || entry.shareId || entry.sourceIds)
            return entry;
          if (
            expectedKeys &&
            (entry.tracks.length !== expectedKeys.length ||
              entry.tracks.some(
                (track, index) => trackKey(track) !== expectedKeys[index],
              ))
          )
            return entry;
          const tracks = movePlaylistTrack(entry.tracks, from, to);
          return tracks ? { ...entry, tracks } : entry;
        }),
      ),
    );
    } catch (cause) {
      setSharedError(cause instanceof Error ? cause.message : '保存排序失败');
    }
  };
  const updateDropTarget = () => {
    const state = drag.current;
    if (!state) return;
    const to = calculateQueueDragTarget(
      state.from,
      state.keys.length,
      state.translation - state.origin,
      scrollOffset.current - state.scrollStart,
      playlistRowHeight,
    );
    if (state.to !== to) {
      state.to = to;
      setDragTarget(to);
    }
  };
  const startDrag = (from: number, translation: number) => {
    if (!item || item.tracks.length < 2) return;
    stopAutoScroll();
    drag.current = {
      from,
      to: from,
      origin: translation,
      translation,
      scrollStart: scrollOffset.current,
      keys: item.tracks.map(trackKey),
    };
    setDragTarget(from);
  };
  const updateDrag = (translation: number) => {
    const state = drag.current;
    if (!state) return;
    state.translation = translation;
    updateDropTarget();
    const y =
      listTop.current +
      (state.from + 0.5) * playlistRowHeight -
      state.scrollStart +
      translation -
      state.origin;
    const direction = queueScrollDirection(
      y,
      viewportHeight.current,
      playlistRowHeight,
    );
    if (direction === scrollDirection.current) return;
    stopAutoScroll();
    if (!direction) return;
    scrollDirection.current = direction;
    scrollTimer.current = setInterval(() => {
      const max = Math.max(0, contentHeight.current - viewportHeight.current);
      const next = Math.max(
        0,
        Math.min(max, scrollOffset.current + direction * 8),
      );
      if (next === scrollOffset.current) return;
      scrollOffset.current = next;
      pageRef.current?.scrollTo({ y: next, animated: false });
      updateDropTarget();
    }, 16);
  };
  const endDrag = () => {
    const state = drag.current;
    stopAutoScroll();
    drag.current = null;
    setDragTarget(null);
    if (state && state.from !== state.to)
      moveTrack(state.from, state.to, state.keys);
  };
  const toggleTrack = (key: string) =>
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const exitSelection = () => {
    stopAutoScroll();
    drag.current = null;
    setDragTarget(null);
    setSelectMode(false);
    setSelected(new Set());
  };
  useEffect(() => navigation.addListener('beforeRemove', event => {
    if (trackMenu.visible) { event.preventDefault(); trackMenuRef.current?.dismiss(); }
    else if (playlistSearch) { event.preventDefault(); setPlaylistSearch(false); }
    else if (selectMode) { event.preventDefault(); setSelectMode(false); setSelected(new Set()); }
  }), [navigation, trackMenu.visible, playlistSearch, selectMode]);
  const chooseSort = (next: PlaylistSort) => {
    setSort(next);
    if (next.field === 'custom') storage.remove(sortKey);
    else storage.set(sortKey, getPlaylistSortId(next));
    setDialog(null);
  };
  const [error, setError] = useState('');
  useFocusEffect(
    useCallback(() => {
      setItems(readPlaylists());
    }, []),
  );
  if (!item)
    return (
      <Page>
        <Title>歌单不存在</Title>
        <Button label="返回" onPress={() => navigation.goBack()} />
      </Page>
    );
  const playlist = item;
  const remoteMatch =
    /^bilibili:(favorite|collection|series|multi_page):([1-9]\d*)$/.exec(
      playlist.id,
    );
  const remoteType =
    playlist.remoteSource?.type ??
    (remoteMatch?.[1] as
      'favorite' | 'collection' | 'series' | 'multi_page' | undefined);
  const remoteId =
    playlist.remoteSource?.id ??
    (remoteMatch ? Number(remoteMatch[2]) : undefined);
  async function fetchPlaylistMetadata() {
    if (!remoteId || !remoteType || !Number.isSafeInteger(remoteId) || metadataRequest.current) return;
    const controller = new AbortController();
    metadataRequest.current = controller;
    setFetchingPlaylistMetadata(true);
    setError('');
    try {
      const info = remoteType === 'favorite'
        ? (await getFavoritePage(remoteId, 1, controller.signal)).info
        : remoteType === 'collection'
          ? (await getCollection(remoteId, controller.signal)).info
          : remoteType === 'series'
            ? await (async () => {
                const result = await getSeriesInfo(remoteId, controller.signal);
                const firstPage = await getSeriesPage(remoteId, result.mid, 1, controller.signal);
                return { title: result.name, intro: result.description, cover: firstPage.archives?.[0]?.pic };
              })()
            : await getVideo(avToBv(BigInt(remoteId)), controller.signal).then(result => ({ title: result.title, intro: result.description, cover: result.pic }));
      if (controller.signal.aborted) return;
      if (!info?.title) throw new Error('远程数据缺少标题');
      setName(info.title);
      setPlaylistDescription(info.intro ?? '');
      setPlaylistCover(info.cover ?? '');
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : '获取远程数据失败');
    } finally {
      if (metadataRequest.current === controller) {
        metadataRequest.current = null;
        setFetchingPlaylistMetadata(false);
      }
    }
  }
  async function refreshFavorite() {
    if (
      !remoteId ||
      !remoteType ||
      !Number.isSafeInteger(remoteId) ||
      syncRequest.current
    )
      return;
    const controller = new AbortController();
    const initialTracks = JSON.stringify(playlist.tracks);
    syncRequest.current = controller;
    syncCookie.current = readBilibiliCookie();
    setDialog(null);
    setSharedError('');
    setSyncProgress('正在读取 B 站歌单…');
    try {
      const authorRequest = !playlist.remoteAuthor?.mid
        ? fetchRemotePlaylistAuthor(remoteType, remoteId, controller.signal)
        : Promise.resolve(undefined);
      const videos =
        remoteType === 'favorite'
          ? await getFavoriteQueue(remoteId, controller.signal, true)
          : remoteType === 'multi_page'
            ? await (async () => {
                const bvid = avToBv(BigInt(remoteId));
                const [video, parts] = await Promise.all([
                  getVideo(bvid, controller.signal),
                  getParts(bvid, controller.signal),
                ]);
                if (video.pageCount && parts.length !== video.pageCount) throw new Error('视频分 P 数据不完整，请重试');
                return partQueue(video, parts);
              })()
            : await getCollectionQueue(remoteId, remoteType, controller.signal);
      if (remoteType !== 'favorite' && !videos.length)
        throw new Error('列表没有可同步的视频');
      const tracks = await prepareFavoriteSync(
        videos,
        remoteType === 'favorite' && (readExpandMultiPageOnSync() ?? false),
        getParts,
        controller.signal,
        (done, total) => setSyncProgress(`正在展开分 P：${done}/${total}`),
        remoteType === 'favorite' ? playlist.tracks : [],
      );
      const author = await authorRequest;
      if (controller.signal.aborted) return;
      setItems(
        updatePlaylists(previous =>
          replaceFavoriteTracks(previous, playlist.id, initialTracks, tracks, Date.now(), author),
        ),
      );
    } catch (cause) {
      if (!controller.signal.aborted) {
        setSharedError(cause instanceof Error ? cause.message : '同步失败');
        setSyncProgress('');
        controller.abort();
      }
    } finally {
      if (syncRequest.current === controller) syncRequest.current = null;
      if (!controller.signal.aborted) setSyncProgress('');
    }
  }
  const currentSession = playlistSession;
  const canEditShared =
    !!playlist.shareId &&
    !!currentSession &&
    playlist.shareAccountId === currentSession.account.id &&
    (playlist.shareRole === 'owner' || playlist.shareRole === 'editor');
  const canRename =
    !playlist.shareId || (canEditShared && playlist.shareRole === 'owner');
  const menuTrack = trackMenu.track;
  const menuDownload = trackMenu.task;
  const resumeTracks = multiPageBvid
    ? playlist.tracks.filter(
        track => track.bvid === multiPageBvid && !!track.cid && !track.unavailable,
      )
    : [];
  const resumeParts = resumeTracks.map(track => ({
    uniqueKey: `${track.bvid}:${track.cid}`,
    bilibiliMetadata: { cid: track.cid ?? null },
  }));
  const currentKey =
    !playback.ended &&
    playback.video?.bvid === multiPageBvid &&
    playback.selected &&
    playback.selectedVideo.current === multiPageBvid
      ? `${multiPageBvid}:${playback.selected.cid}`
      : undefined;
  const resumeIndex = findResumePartIndex(resumeParts, currentKey, lastHistory);
  const resumeTrack = resumeIndex >= 0 ? resumeTracks[resumeIndex] : undefined;
  const isResumeCurrent =
    !!resumeTrack && currentKey === `${resumeTrack.bvid}:${resumeTrack.cid}`;
  const ordered = sortTracks(playlist.tracks, sort);
  const playableTracks = ordered.filter(track => !track.unavailable);
  const selectedPlayableTracks = playableTracks.filter(track => selected.has(trackKey(track)));
  const queue = playableTracks.map(track => ({ ...track, queueCid: track.cid }));
  const offlineQueue = isOffline ? offlinePlaylistQueue(queue, playlistDownloads) : queue;
  const filtered = ordered.filter(track =>
    !playlistSearch || `${track.title} ${track.author}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  function play(track: VideoResult) {
    if (track.unavailable) return;
    const index = offlineQueue.findIndex(entry => trackKey(entry) === trackKey(track));
    if (index < 0) {
      setTrackMessage('当前无网络，无法播放，请检查网络设置');
      return;
    }
    setTrackMessage(isOffline && offlineQueue.length < queue.length ? '当前离线，仅添加可播放的已下载歌曲到播放队列' : '');
    playback.playReplacementQueue(offlineQueue, index, playlist.playerPreference);
  }

  async function cacheTracks(tracks: VideoResult[], openDownloads = false) {
    if (!downloadMounted.current || singleDownload.current) return;
    const controller = new AbortController();
    singleDownload.current = controller;
    setTrackMessage('正在准备下载');

    try {
      const result = await enqueuePlaylistDownloads(tracks, {
        getParts,
        enqueue: (video, part, signal) => downloads.downloadTrack(video, part, signal),
        getKnownPart: (video, cid) => downloads.snapshot().find(task => task.video.bvid === video.bvid && task.part.cid === cid)?.part,
      }, controller.signal, () => {});

      if (!controller.signal.aborted) {
        const notice = result.failures.length ? result.failures.join('；') : undefined;
        setTrackMessage(notice ?? (openDownloads ? '' : result.added ? '已开始下载' : '歌曲已下载或正在下载'));

        if (openDownloads) navigation.navigate('Downloads', { notice });
      }
    } catch (cause) {
      if (!controller.signal.aborted) setTrackMessage(cause instanceof Error ? cause.message : '缓存音频失败');
    } finally {
      if (singleDownload.current === controller) singleDownload.current = null;
    }
  }

  const cacheTrack = (track: VideoResult) => cacheTracks([track]);
  function rename() {
    const title = name.trim();
    if (!title) {
      setError('请输入歌单名称');
      return;
    }
    if (playlist.shareId) {
      if (!canRename || !currentSession || sharedOperation.current) return;
      try {
        queueSharedTitle(currentSession.account.id, playlist.shareId, title, playlistDescription.trim(), playlistCover.trim());
        setItems(readPlaylists());
        setError('');
        setDialog(null);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : '保存歌单名称失败');
      }
      return;
    }
    try {
    setItems(
      updatePlaylists(previous =>
        previous.map(entry =>
          entry.id === playlist.id ? { ...entry, title, description: playlistDescription.trim(), coverUrl: playlistCover.trim() } : entry,
        ),
      ),
    );
    setError('');
    setDialog(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '保存歌单失败');
    }
  }
  function remove(tracks: VideoResult[], fromSelection = false) {
    if (!tracks.length) return;
    dismissTrackMenu();
    const latest = readPlaylists().find(entry => entry.id === playlist.id);
    const session = readBBPlayerSession();
    if (!latest || latest.sourceIds) {
      setSharedError('歌单状态已改变，请重新打开');
      return;
    }
    if (latest.shareId) {
      if (!session || latest.shareAccountId !== session.account.id ||
          (latest.shareRole !== 'owner' && latest.shareRole !== 'editor') || sharedOperation.current) {
        setSharedError('歌单权限已改变，无法移除歌曲');
        return;
      }
      try {
        queueSharedRemoval(session.account.id, latest.shareId, tracks);
        setItems(readPlaylists());
        setSharedError('');
        if (fromSelection) {
          setDialog(null);
          exitSelection();
        }
      } catch (cause) {
        setSharedError(cause instanceof Error ? cause.message : '保存移除操作失败');
      }
      return;
    }
    const keys = new Set(tracks.map(trackKey));
    try {
    setItems(
      updatePlaylists(previous =>
        previous.map(entry =>
          entry.id === playlist.id && !entry.shareId && !entry.sourceIds
            ? {
                ...entry,
                tracks: entry.tracks.filter(
                  video => !keys.has(trackKey(video)),
                ),
              }
            : entry,
        ),
      ),
    );
    if (fromSelection) {
      setDialog(null);
      exitSelection();
    }
    setSharedError('');
    } catch (cause) {
      setSharedError(cause instanceof Error ? cause.message : '移除歌曲失败');
    }
  }
  return (
    <>
    <PlaylistDetailPage
      backgroundColor={playlistColors.backgroundColor}
      scrollRef={pageRef}
      onScroll={event => { scrollOffset.current = event.nativeEvent.contentOffset.y; }}
      onLayout={event => { viewportHeight.current = event.nativeEvent.layout.height; }}
      onContentSizeChange={(_, height) => { contentHeight.current = height; }}
      toolbar={<PlaylistToolbar title={selectMode ? `已选择\u2009${selected.size}\u2009首` : playlist.title}
        selectionMode={selectMode}
        onTitlePress={handleTitleDoubleTap}
        onBack={() => { if (playlistSearch) setPlaylistSearch(false); else if (selectMode) exitSelection(); else navigation.goBack(); }}>
        {selectMode ? <>
          <Appbar.Action style={{ width: 44, height: 44, marginHorizontal: 4 }} icon="select-all" testID="local-playlist-select-all" accessibilityLabel="全选" onPress={() => setSelected(new Set(filtered.filter(track => !track.unavailable).map(trackKey)))} />
          <Appbar.Action style={{ width: 44, height: 44, marginHorizontal: 4 }} icon="select-compare" testID="local-playlist-invert-selection" accessibilityLabel="反选" onPress={() => setSelected(previous => { const next = new Set(previous); filtered.forEach(track => { if (!track.unavailable) { const key = trackKey(track); if (next.has(key)) next.delete(key); else next.add(key); } }); return next; })} />
          {((!playlist.shareId && !playlist.sourceIds) || canEditShared) ? <Appbar.Action style={{ width: 44, height: 44, marginHorizontal: 4 }} icon="trash-can" testID="local-playlist-delete-selected" accessibilityLabel="移除所选歌曲" onPress={() => setDialog('removeSelected')} /> : null}
          <Appbar.Action style={{ width: 44, height: 44, marginHorizontal: 4 }} icon="playlist-plus" testID="local-playlist-batch-add" accessibilityLabel="添加到歌单" disabled={!selectedPlayableTracks.length} onPress={() => setAddingSelected(true)} />
        </> : <>
          <Appbar.Action icon={playlistSearch ? 'close' : 'magnify'} accessibilityLabel={playlistSearch ? '关闭搜索' : '搜索歌曲'} testID="local-playlist-search" onPress={() => setPlaylistSearch(value => !value)} />
        <Menu
          visible={menuOpen}
          onDismiss={() => setMenuOpen(false)}
          anchor={<Appbar.Action icon="dots-vertical" accessibilityLabel="播放列表操作" testID="local-playlist-menu" onPress={() => setMenuOpen(true)} />}
        >
          {!playlist.sourceIds && !playlist.remoteSource && !remoteId && (!playlist.shareId || canEditShared) ? (
            <Menu.Item title="同步到 B 站" onPress={() => { setMenuOpen(false); setSyncToBilibili({ title: playlist.title, bvids: playlist.tracks.map(track => track.bvid) }); }} />
          ) : null}
          {remoteId ? (
            <Menu.Item
              title="同步 B 站歌单"
              disabled={!!syncProgress}
              onPress={() => {
                setMenuOpen(false);
                setDialog('refreshFavorite');
              }}
            />
          ) : null}
          <Menu.Item
            title="播放器偏好"
            onPress={() => {
              setMenuOpen(false);
              setDialog('playerPreference');
            }}
          />
          <Menu.Item
            title="排序方式"
            onPress={() => {
              setMenuOpen(false);
              setDialog('sort');
            }}
          />
          {(!playlist.shareId && !playlist.sourceIds) || canEditShared ? (
            <Menu.Item
              title="手动调整顺序"
              onPress={() => {
                setMenuOpen(false);
                chooseSort({ field: 'custom', order: 'asc' });
                setSelected(new Set());
                setSelectMode(true);
              }}
            />
          ) : null}
          {(!playlist.shareId && !playlist.sourceIds) || canEditShared ? <Menu.Item
            title="选择歌曲"
            onPress={() => {
              setMenuOpen(false);
              setSelectMode(true);
            }}
          /> : null}
          {!playlist.sourceIds ? (
            <Menu.Item
              title={playlist.shareId ? '管理共享歌单' : '共享歌单'}
              onPress={() => {
                setMenuOpen(false);
                navigation.navigate('Sharing', { playlistId: playlist.id });
              }}
            />
          ) : null}
          {canRename ? (
            <Menu.Item
              title="编辑播放列表"
              onPress={() => {
                setMenuOpen(false);
                setName(playlist.title);
                setPlaylistDescription(playlist.description ?? '');
                setPlaylistCover(playlist.coverUrl ?? '');
                setError('');
                setDialog('rename');
              }}
            />
          ) : null}
          {playlist.shareId ? (
            <Menu.Item
              title="查看并刷新共享歌单"
              onPress={() => {
                setMenuOpen(false);
                navigation.navigate('SharedPreview', { id: playlist.shareId! });
              }}
            />
          ) : null}
          <Menu.Item
            title={playlist.isPinned ? '取消置顶' : '置顶'}
            onPress={() => {
              setMenuOpen(false);
              try {
                setItems(updatePlaylists(previous => previous.map(entry => entry.id === playlist.id ? { ...entry, isPinned: !entry.isPinned } : entry)));
              } catch (cause) {
                setSharedError(cause instanceof Error ? cause.message : '保存置顶状态失败');
              }
            }}
          />
          {!playlist.shareId ? (
            <Menu.Item
              title="删除播放列表"
              onPress={() => {
                setMenuOpen(false);
                setDialog('delete');
              }}
            />
          ) : null}
        </Menu>
        </>}
      </PlaylistToolbar>}
      search={<Animated.View pointerEvents={playlistSearch ? 'auto' : 'none'} accessibilityElementsHidden={!playlistSearch} style={[{ overflow: 'hidden' }, searchbarStyle]}><Searchbar placeholder="搜索歌曲" value={query} onChangeText={setQuery} /></Animated.View>}
      sidebar={<>
      {trackMessage ? <Portal><Snackbar visible onDismiss={() => setTrackMessage('')}>{trackMessage}</Snackbar></Portal> : null}
      {syncToBilibili ? <SyncToBilibiliDialog visible title={syncToBilibili.title} bvids={syncToBilibili.bvids} onClose={() => setSyncToBilibili(null)} /> : null}
      {downloadAllConfirm ? <Portal><PlaylistDownloadConfirmation onClose={() => setDownloadAllConfirm(false)} onConfirm={() => { void cacheTracks(playableTracks, true); }} /></Portal> : null}
      <PlaylistHeader {...playlistColors} sidebar={isTwoPane} playlist={{ id: playlist.id, title: playlist.title, type: playlist.sourceIds ? 'dynamic' : remoteType ?? 'local', itemCount: playlist.tracks.length, validTrackCount: playableTracks.length, coverUrl: playlist.coverUrl, description: playlist.description, lastSyncedAt: playlist.lastSyncedAt, shareId: playlist.shareId, shareRole: playlist.shareRole, author: playlist.remoteAuthor ? { name: playlist.remoteAuthor.name, remoteId: playlist.remoteAuthor.mid, source: 'bilibili' } : undefined }}
        shareMembers={headerMembers} onPressShareMember={() => navigation.navigate('Sharing', { playlistId: playlist.id })}
        totalDuration={playlistDuration(playlist.tracks)}
        onClickPlayAll={() => { if (isOffline && !offlineQueue.length) setTrackMessage('当前离线，没有可播放的已下载歌曲'); else if (playableTracks.length) play(isOffline ? offlineQueue[0] : playableTracks[0]); }}
        onClickSync={() => { if (remoteId) setDialog('refreshFavorite'); }}
        onClickCopyToLocalPlaylist={() => { setDuplicateName(`${playlist.title}-副本`); setError(''); setDialog('duplicate'); }}
        onClickDownloadAll={() => setDownloadAllConfirm(true)}
        onMessage={setTrackMessage}
        onPressAuthor={author => { if (author.remoteId) navigation.navigate('Uploader', { user: { mid: author.remoteId, uname: author.name } }); }}
        resumeCard={resumeTrack ? { partNumber: resumeIndex + 1, title: resumeTrack.title, listening: isResumeCurrent && !playback.showPlay } : undefined}
        onClickResume={resumeTrack ? () => { if (isResumeCurrent) { if (playback.showPlay) playback.togglePlayback(); } else play(resumeTrack); } : undefined}
      />
      {playlist.sourceIds ? (
        <Text style={styles.body}>
          动态合并歌单 · {playlist.sourceIds.length}{' '}
          个源歌单，内容随源歌单变化。
        </Text>
      ) : playlist.shareId ? (
        <Text style={styles.body}>
          共享歌单（{playlist.shareRole}），
          {canEditShared ? '支持移除歌曲' : '当前为只读'}。
          {readPendingSharedTitles().some(item => item.accountId === playlist.shareAccountId && item.shareId === playlist.shareId) ? ' 信息修改等待联网同步。' : ''}
          {readPendingSharedRemovals().some(item => item.accountId === playlist.shareAccountId && item.shareId === playlist.shareId) ? ' 歌曲移除等待联网同步。' : ''}
          {readPendingSharedAdditions().some(item => item.accountId === playlist.shareAccountId && item.shareId === playlist.shareId) ? ' 歌曲添加等待联网同步。' : ''}
          {readPendingSharedReorders().some(item => item.accountId === playlist.shareAccountId && item.shareId === playlist.shareId) ? ' 排序修改等待联网同步。' : ''}
        </Text>
      ) : null}
      {playlist.shareId ? <SharedSyncFailures accountId={currentSession && currentSession.account.id === playlist.shareAccountId ? currentSession.account.id : undefined} shareId={playlist.shareId} /> : null}
      {syncProgress ? (
        <View>
          <Text style={styles.body}>{syncProgress}</Text>
          <PaperButton
            onPress={() => {
              syncRequest.current?.abort();
              syncRequest.current = null;
              setSyncProgress('');
            }}
          >
            取消同步
          </PaperButton>
        </View>
      ) : null}
      {sharedBusy ? (
        <ActivityIndicator accessibilityLabel="正在更新共享歌单" />
      ) : null}
      {sharedError ? (
        <Text accessibilityRole="alert">{sharedError}</Text>
      ) : null}
      </>}
    >
      <View
        pointerEvents={trackMenu.visible ? 'none' : 'auto'}
        onLayout={event => {
          listTop.current = event.nativeEvent.layout.y;
        }}
      >
        {filtered.map((track, index) => {
          const key = trackKey(track);
          const unavailableOffline = isOffline && !offlineQueue.some(entry => trackKey(entry) === key);
          const downloaded = playlistDownloads.find(task => task.video.bvid === track.bvid &&
            (track.cid === undefined ? task.part.page === 1 : task.part.cid === track.cid));
          const isCurrent = playback.video?.bvid === track.bvid &&
            isSameQueueTrack(track, playback.queue[playback.queueIndex] ?? playback.video);
          const canDrag =
            selectMode &&
            ((!playlist.shareId && !playlist.sourceIds) || canEditShared) &&
            !sharedBusy &&
            sort.field === 'custom' &&
            !playlistSearch;
          return (
            <View
              key={key}
              style={[
                { flexDirection: 'row', alignItems: 'center', minHeight: playlistRowHeight, paddingVertical: 4, paddingHorizontal: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: sheetColors.outlineVariant },
                unavailableOffline && { opacity: 0.4 },
                ((isCurrent && !selectMode) || selected.has(key)) && { backgroundColor: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)' },
                canDrag && { height: playlistRowHeight },
                canDrag &&
                  dragTarget === index && { backgroundColor: '#eaddf2' },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !!track.unavailable }}
                disabled={!!track.unavailable}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}
                onPress={() => {
                  if (selectMode) toggleTrack(key);
                  else if (!isCurrent) {
                    if (unavailableOffline) {
                      setTrackMessage('当前无网络，无法播放，请检查网络设置');
                      return;
                    }
                    if (storage.getBoolean('playlist.ignoreReplaceAlert')) play(track);
                    else setPendingPlayback(track);
                  }
                }}
                onLongPress={() => {
                  if (!selectMode && ((!playlist.shareId && !playlist.sourceIds) || canEditShared)) {
                    setSelected(new Set([key]));
                    setSelectMode(true);
                  }
                }}
              >
                <PlaylistTrackContent index={index} selected={selected.has(key)} selectMode={selectMode} title={track.title} author={track.author}
                  duration={track.duration ? (typeof track.duration === 'number' ? formatLibraryDuration(track.duration) : track.duration) : ''}
                  artwork={<LocalPlaylistArtwork track={track} task={downloaded} />} state={downloaded?.state}
                  mainTitle={!multiPageBvid && track.mainTrackTitle && track.mainTrackTitle !== track.title ? track.mainTrackTitle : undefined} />
              </Pressable>
              {canDrag && !track.unavailable ? (
                <PlaylistDragHandle
                  position={index}
                  title={track.title}
                  count={filtered.length}
                  onStart={startDrag}
                  onUpdate={updateDrag}
                  onEnd={endDrag}
                  onMove={moveTrack}
                />
              ) : null}
              {!selectMode && !track.unavailable ? <>
                <Pressable accessibilityRole="button" accessibilityLabel={`${track.title}的操作`} style={{ padding: 10, borderRadius: 99999 }} onPress={() => setTrackMenu({ visible: true, track, task: downloaded })}><PaperIcon source="dots-vertical" size={20} color={sheetColors.primary} /></Pressable>

              </> : null}
            </View>
          );
        })}
      </View>
      {!filtered.length ? (
        <Text style={styles.emptyText}>
          {query.trim() ? '没有找到歌曲' : '播放列表暂无歌曲'}
        </Text>
      ) : null}
      <PlaylistPicker
        visible={addingTrack !== null}
        videos={addingTrack ? [addingTrack] : []}
        onClose={() => setAddingTrack(null)}
      />
      <PlaylistPicker
        visible={addingSelected}
        batch
        videos={playlist.tracks.filter(track => !track.unavailable && selected.has(trackKey(track)))}
        excludePlaylistId={playlist.id}
        onClose={completed => {
          setAddingSelected(false);
          if (completed) {
            setItems(readPlaylists());
            exitSelection();
          }
        }}
      />
      {removingTrack ? <Portal><SourceAlert title="确定？" message="确定从列表中移除该歌曲？" confirmText="确定" cancelable
        onClose={() => setRemovingTrack(null)}
        onConfirm={() => {
          const latest = readPlaylists().find(entry => entry.id === playlist.id);
          const track = latest?.tracks.find(entry => trackKey(entry) === trackKey(removingTrack));
          if (!track) { setTrackMessage('歌曲已从播放列表移除'); return; }
          remove([track]);
        }}
      /></Portal> : null}
      {editingTrack ? <TrackMetadataDialog track={editingTrack} cid={editingTrack.cid} firstCid={playback.video?.bvid === editingTrack.bvid && playback.selected?.page === 1 ? playback.selected.cid : undefined} onClose={() => setEditingTrack(null)} onSaved={(title, cover) => {
        const currentCid = playback.selectedVideo.current === editingTrack.bvid ? playback.selected?.cid : undefined;
        if (playback.video?.bvid === editingTrack.bvid && (editingTrack.cid === undefined ? playback.selected?.page === 1 || currentCid === undefined : currentCid === editingTrack.cid)) {
          playback.setVideo({ ...playback.video, title, pic: cover ?? undefined });
          playback.updateQueueMetadata(playback.queueIndex, title, cover);
        }
      }} /> : null}
      <Portal>
        <Dialog
          visible={dialog !== null}
          onDismiss={() => {
            if (!sharedBusy) setDialog(null);
          }}
        >
          <Dialog.Title>
            {dialog === 'refreshFavorite'
              ? '同步 B 站歌单'
              : dialog === 'syncOptions'
                ? '同步收藏夹'
              : dialog === 'playerPreference'
                ? '播放器偏好'
                : dialog === 'duplicate'
                  ? '复制播放列表'
                : dialog === 'rename'
                  ? '编辑信息'
                  : dialog === 'delete'
                    ? '删除播放列表'
                    : dialog === 'sort'
                      ? '排序方式'
                      : '移除歌曲'}
          </Dialog.Title>
          <Dialog.Content>
            {dialog === 'refreshFavorite' ? (
              <Text style={styles.body}>
                同步将按 B
                站收藏夹当前内容替换此歌单的歌曲及顺序，本地添加或调整的歌曲会被覆盖。是否继续？
              </Text>
            ) : null}
            {dialog === 'syncOptions' ? (
              <>
                <View style={styles.settingsItem}>
                  <Text style={[styles.label, styles.listText]}>展开分 P 视频</Text>
                  <Switch accessibilityLabel="展开分 P 视频" value={expandSync} onValueChange={setExpandSync} />
                </View>
                <Text style={styles.body}>开启后，每个分 P 将作为独立曲目同步，首次获取可能需要更长时间。此选项之后可在通用设置中修改。</Text>
              </>
            ) : null}
            {dialog === 'playerPreference' ? (
              <>
                <Text style={styles.body}>
                  仅影响从此歌单开始的新播放，不会切换当前播放器。
                </Text>
                {(['inherit', 'music', 'podcast'] as const).map(preference => (
                  <Pressable
                    key={preference}
                    accessibilityRole="radio"
                    accessibilityState={{
                      checked:
                        (playlist.playerPreference ?? 'inherit') === preference,
                    }}
                    style={styles.dialogOption}
                    onPress={() => {
                      try {
                      setItems(
                        updatePlaylists(previous =>
                          previous.map(entry =>
                            entry.id === playlist.id
                              ? { ...entry, playerPreference: preference }
                              : entry,
                          ),
                        ),
                      );
                      setDialog(null);
                      } catch (cause) {
                        setSharedError(cause instanceof Error ? cause.message : '保存播放偏好失败');
                      }
                    }}
                  >
                    <Text style={styles.body}>
                      {(playlist.playerPreference ?? 'inherit') === preference
                        ? '●'
                        : '○'}{' '}
                      {preference === 'inherit'
                        ? `跟随全局（${readDefaultPlayerMode() === 'podcast' ? '播客' : '音乐'}）`
                        : preference === 'podcast'
                          ? '播客'
                          : '音乐'}
                    </Text>
                  </Pressable>
                ))}
              </>
            ) : null}
            {dialog === 'rename' ? (
              <>
                <PaperTextInput accessibilityLabel="播放列表名称" label="标题" mode="outlined" value={name} onChangeText={setName} disabled={fetchingPlaylistMetadata} />
                <>
                  <PaperTextInput accessibilityLabel="播放列表描述" label="描述" mode="outlined" value={playlistDescription} onChangeText={setPlaylistDescription} disabled={fetchingPlaylistMetadata} multiline blurOnSubmit returnKeyType="done" style={{ maxHeight: 150 }} />
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <PaperTextInput accessibilityLabel="播放列表封面" label="封面" mode="outlined" value={playlistCover} onChangeText={setPlaylistCover} disabled={fetchingPlaylistMetadata} autoCapitalize="none" style={{ flex: 1 }} />
                  <PaperIconButton accessibilityLabel="从相册选择封面" icon="image-plus" size={20} disabled={pickingPlaylistCover || fetchingPlaylistMetadata} onPress={() => {
                    setPickingPlaylistCover(true);
                    setError('');
                    void (async () => {
                      const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
                      if (result.didCancel) return;
                      if (result.errorCode) throw new Error(result.errorMessage || '选择图片失败');
                      const image = result.assets?.[0];
                      if (!image?.uri) throw new Error('未获取到图片');
                      const directory = `${FS.DocumentDirectoryPath}/${appConfig.appid}/track-covers`;
                      await FS.mkdir(directory);
                      const extension = image.type === 'image/png' ? 'png' : 'jpg';
                      const target = `${directory}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
                      await FS.copyFile(image.uri.replace(/^file:\/\//, ''), target);
                      setPlaylistCover(`file://${target}`);
                    })().catch(cause => setError(cause instanceof Error ? cause.message : '选择图片失败')).finally(() => setPickingPlaylistCover(false));
                  }} />
                  </View>
                </>
              </>
            ) : null}
            {dialog === 'duplicate' ? <PaperTextInput accessibilityLabel="新播放列表名称" label="新播放列表名称" mode="outlined" value={duplicateName} onChangeText={setDuplicateName} /> : null}
            {dialog === 'delete' ? (
              <Text>确定删除播放列表「{playlist.title}」吗？</Text>
            ) : null}
            {dialog === 'removeSelected' ? (
              <Text>确定从播放列表移除选中的 {selected.size} 首歌曲？</Text>
            ) : null}
            {dialog === 'sort'
              ? PLAYLIST_SORT_OPTIONS.map(option => (
                  <Pressable
                    key={getPlaylistSortId(option)}
                    accessibilityRole="radio"
                    accessibilityState={{
                      checked:
                        getPlaylistSortId(option) === getPlaylistSortId(sort),
                    }}
                    style={styles.dialogOption}
                    onPress={() => chooseSort(option)}
                  >
                    <Text style={styles.body}>
                      {getPlaylistSortId(option) === getPlaylistSortId(sort)
                        ? '●'
                        : '○'}{' '}
                      {getPlaylistSortLabel(option)}
                    </Text>
                  </Pressable>
                ))
              : null}
            {error && (dialog === 'rename' || dialog === 'duplicate') ? (
              <Text accessibilityRole="alert">{error}</Text>
            ) : null}
            {sharedError && (dialog === 'removeSelected' || dialog === 'delete' || dialog === 'playerPreference') ? (
              <Text accessibilityRole="alert">{sharedError}</Text>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            {dialog === 'rename' && remoteType && !playlist.shareId ? <PaperButton disabled={fetchingPlaylistMetadata || pickingPlaylistCover} loading={fetchingPlaylistMetadata} onPress={() => { void fetchPlaylistMetadata(); }}>获取远程数据</PaperButton> : null}
            <PaperButton disabled={sharedBusy} onPress={() => setDialog(null)}>
              取消
            </PaperButton>
            {dialog === 'refreshFavorite' ? (
              <PaperButton
                onPress={() => {
                  if (remoteType === 'favorite' && readExpandMultiPageOnSync() === undefined) {
                    setExpandSync(false);
                    setDialog('syncOptions');
                  } else void refreshFavorite();
                }}
              >
                同步
              </PaperButton>
            ) : null}
            {dialog === 'syncOptions' ? (
              <PaperButton onPress={() => { saveExpandMultiPageOnSync(expandSync); void refreshFavorite(); }}>开始同步</PaperButton>
            ) : null}
            {dialog === 'rename' ? (
              <PaperButton
                disabled={sharedBusy || pickingPlaylistCover || fetchingPlaylistMetadata}
                loading={sharedBusy}
                onPress={rename}
              >
                确定
              </PaperButton>
            ) : null}
            {dialog === 'duplicate' ? <PaperButton disabled={!duplicateName.trim()} onPress={() => {
              const fresh = readPlaylists().find(entry => entry.id === playlist.id);

              if (!fresh) {
                setError('原播放列表已不存在');

                return;
              }

              const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

              try {
                const copy = duplicateLocalPlaylist(fresh, id, duplicateName.trim());
                setItems(updatePlaylists(previous => [...previous, copy]));
                setDialog(null);
                navigation.push('Playlist', { id });
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : '复制播放列表失败');
              }
            }}>确定</PaperButton> : null}
            {dialog === 'delete' ? (
              <PaperButton
                onPress={() => {
                  try {
                  updatePlaylists(previous =>
                    previous.filter(entry => entry.id !== playlist.id),
                  );
                  storage.remove(sortKey);
                  setDialog(null);
                  navigation.goBack();
                  } catch (cause) {
                    setSharedError(cause instanceof Error ? cause.message : '删除歌单失败');
                  }
                }}
              >
                删除
              </PaperButton>
            ) : null}
            {dialog === 'removeSelected' ? (
              <PaperButton
                disabled={sharedBusy}
                loading={sharedBusy}
                onPress={() =>
                  remove(
                    playlist.tracks.filter(track =>
                      selected.has(trackKey(track)),
                    ),
                    true,
                  )
                }
              >
                移除
              </PaperButton>
            ) : null}
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <Portal>
        <Dialog visible={pendingPlayback !== null} onDismiss={() => setPendingPlayback(null)}>
          <Dialog.Title>替换播放列表</Dialog.Title>
          <Dialog.Content><Text>点击列表中的单曲会直接替换当前播放列表，是否继续？（下次不再提醒）</Text></Dialog.Content>
          <Dialog.Actions>
            <PaperButton onPress={() => setPendingPlayback(null)}>取消</PaperButton>
            <PaperButton onPress={() => {
              const track = pendingPlayback;
              setPendingPlayback(null);
              if (!track || !playableTracks.some(item => trackKey(item) === trackKey(track))) return;
              if (isOffline && !offlineQueue.some(entry => trackKey(entry) === trackKey(track))) {
                setTrackMessage('当前无网络，无法播放，请检查网络设置');
                return;
              }
              storage.set('playlist.ignoreReplaceAlert', true);
              play(track);
            }}>确定</PaperButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </PlaylistDetailPage>
    <TrackActionSheet controllerRef={trackMenuRef} visible={trackMenu.visible} onDismiss={dismissTrackMenu}
      title={menuTrack?.title ?? ''} artistName={menuTrack?.author}
      artwork={menuTrack ? <LocalPlaylistArtwork track={menuTrack} task={menuDownload} /> : null}
      items={menuTrack ? localTrackMenu({
        playlistType: playlist.sourceIds ? 'dynamic' : remoteType ?? 'local',
        isReadOnly: !!playlist.sourceIds || (!!playlist.shareId && !canEditShared),
        isBilibili: true,
        downloadState: menuDownload?.state,
        actions: {
          playNext: () => {
            if (playback.queueNext({ ...menuTrack, queueCid: menuTrack.cid }, playlist.playerPreference)) setTrackMessage('添加到下一首播放成功');
            else setTrackMessage('无法添加到播放队列');
          },
          addToPlaylist: () => setAddingTrack(menuTrack),
          viewDetails: () => navigation.navigate('MultiPage', { video: menuTrack }),
          viewUploader: () => { if (menuTrack.mid) navigation.navigate('Uploader', { user: { mid: menuTrack.mid, uname: menuTrack.author } }); },
          download: () => {
            if (menuDownload?.state === 'completed') void downloads.remove(menuDownload.id).then(() => setTrackMessage('删除缓存成功')).catch(cause => setTrackMessage(cause instanceof Error ? cause.message : '删除缓存失败'));
            else void cacheTrack(menuTrack);
          },
          copyCover: () => { Clipboard.setString(menuTrack.pic ?? ''); setTrackMessage('已复制到剪贴板'); },
          editMetadata: () => setEditingTrack(menuTrack),
          deleteTrack: () => setRemovingTrack(menuTrack),
        },
      }) : []}
    />
    </>
  );
}

type Playback = ReturnType<typeof usePlaybackEngine> & {
  buffering: boolean;
  checkpointPlayback: () => void;
  prepareBackupRestore: () => void;
};

function qualityChangeMessage(result: ReturnType<typeof qualityChangeAction>) {
  if (result === 'reload') return '正在重新加载当前歌曲';

  if (result === 'loading') return '正在加载当前歌曲，请稍候';

  if (result === 'downloaded') return '默认音质已更新，当前下载文件不受影响';

  if (result === 'no-track') return '默认音质已更新，下一首开始生效';

  return '当前已选择此音质';
}

const PlaybackContext = createContext<Playback | null>(null);

/** 仅展示取流接口返回的标识，不将其当作设备解码或实际输出的确认。 */
function AudioQualityStatus({ playback }: { playback: Playback }) {
  const colors = usePaperTheme().colors;

  const title = !playback.video ? '没有正在播放的歌'
    : playback.loading ? '正在加载当前音轨…'
      : playback.error ? '当前音轨加载失败'
        : playback.url?.startsWith('file://') ? '已下载的音频'
          : playback.reportedQuality ? `接口音轨：${playback.reportedQuality}`
            : '当前音轨信息不可用';

  const description = !playback.video ? '设置将在下一首生效。'
    : playback.url?.startsWith('file://') ? '下载文件使用下载时的音质。'
      : playback.reportedQuality && playback.reportedQuality !== audioQualityLabel(readAudioQuality())
        ? '所选音质不可用或播放失败后，已尝试其他音轨；设备输出未确认。'
        : '音轨信息来自接口，设备解码和实际输出未确认。';

  return <View style={{ backgroundColor: colors.secondaryContainer, borderRadius: 16, padding: 12, marginBottom: 12 }}>
    <PaperText variant="labelMedium" style={{ color: colors.onSecondaryContainer }}>正在播放</PaperText>
    <PaperText variant="titleMedium" style={{ color: colors.onSecondaryContainer }}>{title}</PaperText>
    <PaperText variant="bodySmall" style={{ color: colors.onSecondaryContainer }}>{description}</PaperText>
  </View>;
}

/** 与原版音质面板一致地展示档位描述、徽标和账号可用范围。 */
function AudioQualityOptions({ options, selected, loggedIn, isVip, onSelect }: {
  options: AudioQualityOption[];
  selected: AudioQuality;
  loggedIn: boolean;
  isVip: boolean;
  onSelect: (quality: AudioQuality) => void;
}) {
  const colors = usePaperTheme().colors;
  const selectedId = options.some(option => option.id === selected) ? selected : options[options.length - 1]?.id;

  return <>
    <PaperText variant="labelLarge" style={{ marginTop: 4, marginBottom: 4 }}>默认音质</PaperText>
    <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant, marginBottom: 8 }}>所有歌曲都按这里播放，选择后当前在线歌曲会重新加载；已下载的歌曲使用下载时的音质。没有所选音质时会使用可用音轨。</PaperText>
    {!loggedIn || !isVip ? <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant, marginBottom: 8 }}>{!loggedIn ? '登录 B 站后可选高品及以上' : '开通大会员后可选 Hi-Res 无损和杜比全景声'}</PaperText> : null}
    <View accessibilityRole="radiogroup" style={{ gap: 2 }}>
      {options.map(option => {
        const checked = option.id === selectedId;

        return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked, selected: checked }} onPress={() => onSelect(option.id)} style={{ borderRadius: 12, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: checked ? colors.surfaceVariant : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View pointerEvents="none"><RadioButton value={String(option.id)} status={checked ? 'checked' : 'unchecked'} /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <PaperText variant="titleSmall">{option.name}</PaperText>
              <PaperText variant="labelSmall" style={{ fontWeight: 'bold', color: colors.primary }}>{option.badge}</PaperText>
            </View>
            <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{option.description}</PaperText>
          </View>
        </Pressable>;
      })}
    </View>
  </>;
}

/** 播放器状态归应用根节点所有，页面退出时保留当前流。 */
function usePlaybackEngine() {
  const [restored] = useState(readPlaybackSnapshot);
  const [video, setVideo] = useState<VideoResult | null>(
    () => restored?.queue[restored.index] ? resolveTrackMetadata(restored.queue[restored.index]) : null,
  );
  const [queue, setQueueState] = useState<QueueTrack[]>(
    () => restored?.queue.map(resolveTrackMetadata) ?? [],
  );
  const [queueIndex, setQueueIndex] = useState(() => restored?.index ?? 0);
  const [shuffle, setShuffleState] = useState(readShuffle);
  const [orderOverride, setOrderOverride] = useState<number[] | null>(null);
  const orderRef = useRef<number[]>([]);
  const queueRef = useRef<QueueTrack[]>([]);
  const setQueue = useCallback((next: QueueTrack[], preserveOrder = false) => {
    const canPreserve = preserveOrder && queueRef.current.length === orderRef.current.length && queueRef.current.every((item, index) => next[index] === item);
    setOrderOverride(canPreserve ? appendQueueOrder(orderRef.current, next.length) : null);
    setQueueState(next.map(resolveTrackMetadata));
  }, []);
  const updateQueueMetadata = useCallback((index: number, title: string, cover: string | null) => {
    // 元数据更新不会改变曲目顺序，随机播放时保留当前遍历顺序。
    if (orderRef.current.length > 0 && orderRef.current.length === queueRef.current.length)
      setOrderOverride(current => current ?? [...orderRef.current]);
    setQueueState(current => current.map((item, position) => position === index ? { ...item, title, pic: cover ?? undefined } : resolveTrackMetadata(item)));
  }, []);
  const setShuffle = useCallback((next: boolean) => {
    setOrderOverride(null);
    setShuffleState(next);
  }, []);
  // 队列或随机模式变化时固定一份遍历顺序，切歌不会重新洗牌。
  const order = useMemo(
    () =>
      shuffle
        ? (orderOverride ??
          shuffleOrder(queue.length, Math.min(queueIndex, queue.length - 1)))
        : queue.map((_, index) => index),
    [queue, shuffle, orderOverride],
  );
  useEffect(() => { orderRef.current = order; queueRef.current = queue; }, [order, queue]);
  const [parts, setParts] = useState<Part[]>([]);
  const [selected, setSelected] = useState<Part>();
  const [urls, setUrls] = useState<string[]>([]);
  const [audioCandidates, setAudioCandidates] = useState<AudioCandidateQuality[]>([]);
  const [stream, setStream] = useState(0);
  const [paused, setPaused] = useState(() =>
    restored ? !readAutoplayOnStart() : false,
  );
  const [mode, setMode] = useState(
    () => restored?.mode ?? readDefaultPlayerMode(),
  );
  const [speed, setSpeed] = useState(1);
  const [sleepEndTime, setSleepEndTime] = useState<number | null>(null);
  useEffect(() => {
    if (sleepEndTime === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const remaining = sleepEndTime - Date.now();
      if (remaining <= 0) {
        setPaused(true);
        setSleepEndTime(null);
      } else {
        timer = setTimeout(check, Math.min(remaining, 2147483647));
      }
    };
    check();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        clearTimeout(timer);
        check();
      }
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [sleepEndTime]);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    if (!paused) setEnded(false);
  }, [paused]);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(readRepeatMode);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [error, setError] = useState('');
  const [queueError, setQueueError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const player = useRef<VideoRef>(null);
  const resumePosition = useRef(0);
  const streamRequest = useRef<AbortController | null>(null);
  const progressiveAttempted = useRef(false);
  const progressiveInFlight = useRef<AbortController | null>(null);
  const pendingRestore = useRef(
    restored && readRestorePosition()
      ? {
          bvid: restored.queue[restored.index].bvid,
          cid: restored.cid,
          position: restored.position,
        }
      : null,
  );
  const selectedVideo = useRef<string | null>(null);
  const pendingQueueSelection = useRef<{ bvid: string; cid: number } | null>(null);
  const requestedPart = useRef<{
    bvid: string;
    cid: number;
    offline?: boolean;
  } | null>(
    restored
      ? {
          bvid: restored.queue[restored.index].bvid,
          cid: restored.cid,
          offline: restored.offline,
        }
      : null,
  );
  const [partsRetry, setPartsRetry] = useState(0);
  const [offlineOnly, setOfflineOnly] = useState(
    () => restored?.offline ?? false,
  );

  function refreshPlayback() {
    if (video && selected && selectedVideo.current === video.bvid) {
      pendingRestore.current = {
        bvid: video.bvid,
        cid: selected.cid,
        position: snapshotPosition({ position, duration }, resumePosition.current),
      };
      setRetry(value => value + 1);
    } else {
      setPartsRetry(value => value + 1);
    }
  }

  function retryPlayback() {
    setPaused(false);
    refreshPlayback();
  }

  function changeAudioQuality(next: AudioQuality) {
    const currentUrl = urls[stream];
    const action = qualityChangeAction({ previous: readAudioQuality(), next, hasTrack: !!video, offlineOnly, currentUrl, loading, reportedQuality: audioCandidates.find(candidate => candidate.url === currentUrl)?.quality });

    if (action !== 'unchanged' && action !== 'loading') saveAudioQuality(next);

    if (action === 'reload') refreshPlayback();

    return action;
  }

  function tryProgressivePlayback(message: string) {
    const controller = streamRequest.current;
    const kind = playbackFallbackKind(urls);

    if (controller && progressiveInFlight.current === controller) return;

    const fail = () => {
      setUrls([]);
      setLoading(false);
      setPaused(true);
      setError(message);
    };

    if (!video || !selected || offlineOnly || !controller || controller.signal.aborted || (kind === 'progressive' && progressiveAttempted.current)) {
      fail();

      return;
    }

    if (kind === 'progressive') progressiveAttempted.current = true;
    progressiveInFlight.current = controller;
    resumePosition.current = snapshotPosition({ position, duration }, resumePosition.current);
    setUrls([]);
    setAudioCandidates([]);
    setLoading(true);

    const saveMeasured = (value: number) => {
      if (!controller.signal.aborted) saveTrackLoudness(video.bvid, selected.cid, value);
    };

    void resolveProgressiveFallback(controller.signal, urls, () => withPlaybackTimeout(controller.signal, signal =>
      kind === 'online'
        ? getAudioUrls(video.bvid, selected.cid, signal, readAudioQuality(), readCdnPreference(), true, saveMeasured, candidates => { if (!controller.signal.aborted) setAudioCandidates(candidates); })
        : getProgressiveAudioUrls(video.bvid, selected.cid, signal, readCdnPreference(), saveMeasured),
    ),
    ).then(result => {
      if (controller.signal.aborted || result.status === 'cancelled') return;

      if (result.status === 'failed') {
        fail();

        return;
      }

      setStream(0);
      setUrls(result.urls);
    })
      .finally(() => {
        if (progressiveInFlight.current === controller) progressiveInFlight.current = null;
      });
  }

  /** 与原版 addToEnd 一致：保留现有队列，追加并播放新曲。 */
  function playAddedTrack(track: QueueTrack) {
    const next = [...queue, track];
    setQueueError('');
    const cid = track.queueCid ?? track.cid;
    pendingQueueSelection.current = cid === undefined ? null : { bvid: track.bvid, cid };

    if (!queue.length) setMode(readDefaultPlayerMode());
    setQueue(next, queue.length > 0);
    setQueueIndex(queue.length);
    setOfflineOnly(!!track.offline);
    setPaused(false);
    requestedPart.current = cid === undefined ? null : { bvid: track.bvid, cid, offline: track.offline };

    if (video?.bvid === track.bvid) setPartsRetry(value => value + 1);
    setVideo(resolveTrackMetadata(track));
  }

  /** 替换队列并从指定曲目播放，保留当前页面。 */
  function playReplacementQueue(tracks: QueueTrack[], startIndex = 0, preference?: PlayerPreference) {
    const first = tracks[startIndex];

    if (!first) return;
    setQueueError('');

    setQueue(tracks);
    setQueueIndex(startIndex);
    setMode(resolvePlayerMode(preference, readDefaultPlayerMode()));
    setOfflineOnly(!!first.offline);
    setPaused(false);
    setEnded(false);
    pendingRestore.current = null;
    resumePosition.current = 0;
    const cid = first.queueCid ?? first.cid;
    pendingQueueSelection.current = cid === undefined ? null : { bvid: first.bvid, cid };
    setVideo(resolveTrackMetadata(first));

    if (video?.bvid === first.bvid && selectedVideo.current === first.bvid && (cid === undefined || selected?.cid === cid)) {
      if (urls.length) {
        player.current?.seek(0);
        setPosition(0);
      } else if (!loading) retryPlayback();

      return;
    }

    requestedPart.current = cid === undefined ? null : { bvid: first.bvid, cid, offline: first.offline };

    if (video?.bvid === first.bvid) setPartsRetry(value => value + 1);
  }

  function queueNext(track: QueueTrack, preference?: PlayerPreference) {
    setQueueError('');
    if (!video && !queue.length) {
      setMode(resolvePlayerMode(preference, readDefaultPlayerMode()));
      setQueue([track]);
      setQueueIndex(0);
      setOfflineOnly(!!track.offline);
      setPaused(true);
      const cid = track.queueCid ?? track.cid;
      requestedPart.current = cid === undefined ? null : { bvid: track.bvid, cid, offline: track.offline };
      setVideo(resolveTrackMetadata(track));
      return true;
    }
    if (!video) return false;
    const next = insertNext(queue, order, queueIndex, track);
    if (!next) return false;
    setQueueState(next.queue);
    setOrderOverride(next.order);
    return true;
  }

  function clearQueue() {
    setQueueError('');
    pendingQueueSelection.current = null;
    clearPlaybackSnapshot();
    pendingRestore.current = null;
    setPaused(true);
    setUrls([]);
    setVideo(null);
    setSelected(undefined);
    setParts([]);
    selectedVideo.current = null;
    requestedPart.current = null;
    setQueueState([]);
    setQueueIndex(0);
    setOrderOverride(null);
    setPosition(0);
    setDuration(0);
    setLoading(false);
    setError('');
  }
  function moveQueuedItem(from: number, to: number) {
    const result = moveQueuePosition(
      queue,
      order,
      queueIndex,
      from,
      to,
      shuffle,
    );
    if (!result) return;
    setQueueState(result.queue);
    setQueueIndex(result.current);
    setOrderOverride(shuffle ? result.order : null);
  }
  function reverseQueuedItems() {
    const next = reverseRemainingQueue(queue, queueIndex, shuffle);
    if (!next) return;
    setQueueState(next);
    setOrderOverride(null);
  }
  function removeQueuedItem(index: number) {
    const result = removeQueueEntry(queue, order, queueIndex, index);
    if (!result) return false;
    if (!result.queue.length) {
      clearQueue();
      return true;
    }
    if (result.nextOriginal !== undefined && !playQueueItem(result.nextOriginal)) return false;
    setQueueState(result.queue);
    setQueueIndex(result.current);
    setOrderOverride(result.order);
    return false;
  }
  function playQueueItem(index: number) {
    const item = queue[index];
    if (!item) return false;
    setQueueError('');
    const cid = item.queueCid ?? item.cid;
    if (item.bvid === video?.bvid && selectedVideo.current === item.bvid) {
      if (cid !== undefined) {
        const part =
          parts.find(entry => entry.cid === cid) ??
          downloads
            .snapshot()
            .find(
              task =>
                task.video.bvid === item.bvid &&
                task.part.cid === cid &&
                task.state === 'completed',
            )?.part;
        if (!part) {
          setQueueError('指定的分 P 已不可用');
          return false;
        }
        pendingQueueSelection.current = { bvid: item.bvid, cid };
        setQueueIndex(index);
        setOfflineOnly(!!item.offline);
        setPaused(false);
        if (!parts.some(entry => entry.cid === part.cid))
          setParts([...parts, part].sort((a, b) => a.page - b.page));
        setVideo(resolveTrackMetadata(item));
        setSelected({ ...part });
      } else {
        pendingQueueSelection.current = null;
        setQueueIndex(index);
        setOfflineOnly(!!item.offline);
        setPaused(false);
        if (!urls.length) {
          if (!loading) retryPlayback();
        } else {
          player.current?.seek(0);
          setPosition(0);
        }
      }
    } else {
      pendingQueueSelection.current = cid === undefined ? null : { bvid: item.bvid, cid };
      setQueueIndex(index);
      setOfflineOnly(!!item.offline);
      setPaused(false);
      if (cid !== undefined)
        requestedPart.current = {
          bvid: item.bvid,
          cid,
          offline: item.offline,
        };
      else requestedPart.current = null;

      if (item.bvid === video?.bvid) {
        setPartsRetry(value => value + 1);
      } else {
        setVideo(resolveTrackMetadata(item));
      }
    }
    return true;
  }

  useEffect(() => {
    if (!video) return;
    const controller = new AbortController();
    selectedVideo.current = null;
    setSelected(undefined);
    setParts([]);
    setSeeking(false);
    setUrls([]);
    setError('');
    setLoading(true);
    const savedParts = () =>
      downloads
        .snapshot()
        .filter(
          task => task.video.bvid === video.bvid && task.state === 'completed',
        )
        .map(task => task.part)
        .sort((a, b) => a.page - b.page);
    const partRequest =
      requestedPart.current?.bvid === video.bvid &&
      requestedPart.current.offline
        ? Promise.resolve(savedParts())
        : withPlaybackTimeout(controller.signal, signal => getParts(video.bvid, signal), 30000, '加载分 P 超时，请重试').catch(cause => {
            const local = savedParts();
            if (!controller.signal.aborted && local.length) return local;
            throw cause;
          });
    partRequest
      .then(items => {
        if (controller.signal.aborted) return;
        if (!items.length) throw new Error('没有可播放的分 P');
        setParts(items);
        selectedVideo.current = video.bvid;
        const requested =
          requestedPart.current?.bvid === video.bvid
            ? requestedPart.current.cid
            : undefined;
        const part =
          requested === undefined
            ? items[0]
            : findHistoryPart(items, requested);
        if (!part) throw new Error('历史分 P 已不可用');
        requestedPart.current = null;
        setSelected(part);
      })
      .catch((cause: Error) => {
        if (controller.signal.aborted) return;
        pendingQueueSelection.current = null;
        setError(cause.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [video?.bvid, partsRetry]);

  useEffect(() => {
    if (!video || !selected || selectedVideo.current !== video.bvid) return;
    const controller = new AbortController();
    streamRequest.current = controller;
    progressiveAttempted.current = false;
    progressiveInFlight.current = null;
    setError('');
    setLoading(true);
    setUrls([]);
    setAudioCandidates([]);
    setStream(0);
    setPosition(0);
    setDuration(0);
    const pending = pendingRestore.current;
    resumePosition.current =
      pending && pending.bvid === video.bvid && pending.cid === selected.cid
        ? pending.position
        : mode === 'podcast'
          ? (readTrackResume(video.bvid, selected.cid)?.position ?? 0)
          : 0;
    pendingRestore.current = null;
    resolveInitialPlayback(
      controller.signal,
      offlineOnly,
      () => withPlaybackTimeout(
        controller.signal,
        () => downloads.localUri(video, selected),
        5000,
        '本地音频检查超时',
      ),
      () => withPlaybackTimeout(controller.signal, signal => getAudioUrls(
          video.bvid,
          selected.cid,
          signal,
          readAudioQuality(),
          readCdnPreference(),
          true,
          value => { if (!controller.signal.aborted) saveTrackLoudness(video.bvid, selected.cid, value); },
          candidates => { if (!controller.signal.aborted) setAudioCandidates(candidates); },
        )),
    )
      .then(items => {
        if (!controller.signal.aborted) setUrls(items);
      })
      .catch((cause: Error) => {
        if (controller.signal.aborted) return;
        setError(cause.message);
        setLoading(false);
      });
    return () => {
      controller.abort();
      if (streamRequest.current === controller) streamRequest.current = null;
    };
  }, [video?.bvid, selected, retry, offlineOnly]);

  const url = urls[stream];
  const showPlay = paused || (!url && !loading);
  function togglePlayback() {
    if (!url && !loading) retryPlayback();
    else setPaused(value => !value);
  }
  function restartPlayback() {
    if (!url && !loading) retryPlayback();
    else {
      player.current?.seek(0);
      setPosition(0);
      setPaused(false);
    }
  }
  return {
    video,
    setVideo,
    queue,
    setQueue,
    updateQueueMetadata,
    queueIndex,
    setQueueIndex,
    playQueueItem,
    playAddedTrack,
    playReplacementQueue,
    queueNext,
    removeQueuedItem,
    moveQueuedItem,
    reverseQueuedItems,
    clearQueue,
    order,
    shuffle,
    setShuffle,
    parts,
    setParts,
    selected,
    setSelected,
    urls,
    setUrls,
    stream,
    setStream,
    paused,
    setPaused,
    showPlay,
    togglePlayback,
    restartPlayback,
    repeatMode,
    setRepeatMode,
    ended,
    setEnded,
    mode,
    setMode,
    speed,
    setSpeed,
    sleepEndTime,
    setSleepEndTime,
    duration,
    setDuration,
    position,
    setPosition,
    seeking,
    setSeeking,
    error,
    queueError,
    setQueueError,
    setError,
    loading,
    setLoading,
    retry,
    setRetry,
    retryPlayback,
    changeAudioQuality,
    refreshPlayback,
    tryProgressivePlayback,
    partsRetry,
    setPartsRetry,
    setOfflineOnly,
    offlineOnly,
    player,
    resumePosition,
    streamRequest,
    selectedVideo,
    pendingQueueSelection,
    requestedPart,
    url,
    reportedQuality: reportedAudioQualityLabel(audioCandidates.find(candidate => candidate.url === url)?.quality),
  };
}

function PlaybackProvider({ children }: { children: ReactNode }) {
  const playback = usePlaybackEngine();
  const loudnessEnabled = useSyncExternalStore(subscribeLoudness, readLoudnessEnabled, readLoudnessEnabled);
  const simultaneousPlayback = useSyncExternalStore(subscribeSimultaneousPlayback, readSimultaneousPlayback, readSimultaneousPlayback);

  const measuredLoudness = useSyncExternalStore(
    subscribeLoudness,
    () => playback.video && playback.selected ? readTrackLoudness(playback.video.bvid, playback.selected.cid) : undefined,
    () => undefined,
  );

  const playbackRef = useRef(playback);
  playbackRef.current = playback;
  const session = useRef<PendingPlaySession | null>(null);
  const lastCheckpoint = useRef(0);
  function persistPlayback() {
    const current = playbackRef.current;
    const track = current.queue[current.queueIndex];
    if (!canPersistPlaybackSnapshot({
      videoBvid: current.video?.bvid,
      selectedBvid: current.selectedVideo.current,
      selectedCid: current.selected?.cid,
      queueBvid: track?.bvid,
      requestingPart: current.requestedPart.current !== null,
      pendingSelection: current.pendingQueueSelection.current,
    }) || !current.video || !current.selected)
      return;
    current.pendingQueueSelection.current = null;
    const position = snapshotPosition(session.current, current.resumePosition.current);
    savePlaybackSnapshot({
      queue: current.queue,
      index: current.queueIndex,
      cid: current.selected.cid,
      position: Math.max(0, position),
      offline: current.offlineOnly,
      mode: current.mode,
    });
  }
  function checkpoint() {
    persistPlayback();
    const current = session.current;
    if (!current || current.duration <= 0) return;
    if (current.position <= 0) {
      clearTrackResume(current.video.bvid, current.cid);
      clearPendingPlaySession();
      return;
    }
    current.updatedAt = Date.now();
    saveTrackResume(current.video.bvid, current.cid, {
      position: current.position,
      duration: current.duration,
      updatedAt: current.updatedAt,
    });
    writePendingPlaySession(current);
    lastCheckpoint.current = current.updatedAt;
  }
  function finishSession() {
    const current = session.current;
    session.current = null;
    if (current && current.duration > 0 && current.position <= 0) {
      clearTrackResume(current.video.bvid, current.cid);
      clearPendingPlaySession();
    }
    if (current && current.duration > 0 && current.position > 0) {
      current.updatedAt = Date.now();
      saveTrackResume(current.video.bvid, current.cid, {
        position: current.position,
        duration: current.duration,
        updatedAt: current.updatedAt,
      });
      writePendingPlaySession(current);
      const record = recordFromSession(current);
      appendPlayHistory(record);
      clearPendingPlaySession();
      if (readSendPlayHistory() && readBilibiliCookie()) {
        void reportPlaybackHistory(
          record.video.bvid,
          record.cid,
          record.durationPlayed,
        ).catch(() => {
          // 播放历史上报失败不应中断播放；本地记录已保存。
        });
      }
    }
  }
  useEffect(() => {
    const pending = readPendingPlaySession();
    if (pending && pending.duration > 0)
      appendPlayHistory(recordFromSession(pending));
    clearPendingPlaySession();
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') checkpoint();
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    const video = playback.video;
    const part = playback.selected;
    if (!video || !part || playback.selectedVideo.current !== video.bvid)
      return;
    session.current = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      video,
      cid: part.cid,
      position: 0,
      duration: 0,
      updatedAt: Date.now(),
    };
    return () => {
      finishSession();
    };
  }, [playback.video?.bvid, playback.selected?.cid]);
  useEffect(() => {
    if (playback.paused) checkpoint();
    else if (
      !session.current &&
      playback.video &&
      playback.selected &&
      playback.selectedVideo.current === playback.video.bvid
    ) {
      session.current = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        video: playback.video,
        cid: playback.selected.cid,
        position: playback.position,
        duration: playback.duration,
        updatedAt: Date.now(),
      };
    }
  }, [playback.paused]);
  useEffect(() => {
    persistPlayback();
  }, [
    playback.video?.bvid,
    playback.selected?.cid,
    playback.queue,
    playback.queueIndex,
    playback.offlineOnly,
    playback.mode,
  ]);
  const {
    url,
    player,
    paused,
    setPaused,
    repeatMode,
    speed,
    queue,
    queueIndex,
    playQueueItem,
    order,
    duration,
    setDuration,
    setLoading,
    resumePosition: resumePositionRef,
    seeking,
    setPosition,
    stream,
    urls,
    position,
    setStream,
    setEnded,
    tryProgressivePlayback,
  } = playback;

  const sourceIdentity = { bvid: playback.video?.bvid, cid: playback.selected?.cid, url, request: playback.streamRequest.current };
  const sourceLoadedAt = useRef(0);
  const [buffering, setBuffering] = useState(false);
  const bufferingRef = useRef(false);
  useLayoutEffect(() => {
    sourceLoadedAt.current = Date.now();
    bufferingRef.current = false;
    setBuffering(false);
  }, [sourceIdentity.bvid, sourceIdentity.cid, sourceIdentity.url, sourceIdentity.request]);

  const eventIsCurrent = () => isCurrentSource(sourceIdentity, {
    bvid: playbackRef.current.video?.bvid,
    cid: playbackRef.current.selected?.cid,
    url: playbackRef.current.url,
    request: playbackRef.current.streamRequest.current,
  });

  const onAudioBecomingNoisy = () => {
    if (eventIsCurrent()) setPaused(true);
  };

  const failSource = useRef<(message: string) => void>(() => {});
  useLayoutEffect(() => {
    failSource.current = message => {
      if (!eventIsCurrent()) return;

      if (url && shouldRefreshFailedSource(url, sourceLoadedAt.current, Date.now())) {
        logRuntime('debug', 'player.stream.refresh');
        playback.refreshPlayback();

        return;
      }

      if (stream + 1 < urls.length) {
        logRuntime('debug', 'player.stream.fallback');
        resumePositionRef.current = snapshotPosition(
          { position, duration },
          resumePositionRef.current,
        );
        setLoading(true);
        setStream(stream + 1);
      } else {
        logRuntime('error', 'player.stream.failed');
        tryProgressivePlayback(message);
      }
    };
  });

  useEffect(() => {
    if (!url || paused || !playback.loading) return;

    const attempt = { bvid: sourceIdentity.bvid, cid: sourceIdentity.cid, url, request: sourceIdentity.request };

    const timer = setTimeout(() => {
      const current = playbackRef.current;

      if (!current.paused && current.loading && isCurrentSource(attempt, {
        bvid: current.video?.bvid, cid: current.selected?.cid,
        url: current.url, request: current.streamRequest.current,
      })) failSource.current('音频加载超时，请重试');
    }, 30000);

    return () => clearTimeout(timer);
  }, [url, paused, playback.loading, sourceIdentity.bvid, sourceIdentity.cid, sourceIdentity.request]);

  useEffect(() => {
    if (!url || paused || playback.loading || !buffering) return;

    const attempt = { bvid: sourceIdentity.bvid, cid: sourceIdentity.cid, url, request: sourceIdentity.request };

    const timer = setTimeout(() => {
      const current = playbackRef.current;

      if (!current.paused && !current.loading && bufferingRef.current && isCurrentSource(attempt, {
        bvid: current.video?.bvid, cid: current.selected?.cid,
        url: current.url, request: current.streamRequest.current,
      })) failSource.current('音频缓冲超时，请重试');
    }, 30000);

    return () => clearTimeout(timer);
  }, [url, paused, playback.loading, buffering, sourceIdentity.bvid, sourceIdentity.cid, sourceIdentity.request]);

  return (
    <PlaybackContext.Provider
      value={{
        ...playback,
        buffering,
        checkpointPlayback: checkpoint,
        prepareBackupRestore: () => {
          checkpoint();
          finishSession();
          playback.setPaused(true);
        },
      }}
    >
      {children}
      {url ? (
        <>
          {/* TODO(htyf-native): Orpheus 后台媒体控制及音效待宿主验证，见 docs/htyf-migration-gaps.md。 */}
          <Video
            key={`${sourceIdentity.bvid}:${sourceIdentity.cid}:${url}`}
            ref={player}
            source={
              url.startsWith('file://')
                ? { uri: url }
                : { uri: normalizeMediaUri(url), headers: mediaHeaders }
            }
            style={styles.audio}
            paused={paused}
            volume={loudnessVolume(measuredLoudness, loudnessEnabled)}
            mixWithOthers={simultaneousPlayback ? 'mix' : 'inherit'}
            disableFocus={simultaneousPlayback}
            rate={speed}
            repeat={
              repeatMode === 'track' ||
              (repeatMode === 'queue' && queue.length === 1)
            }
            playInBackground
            playWhenInactive
            progressUpdateInterval={100}
            onAudioBecomingNoisy={onAudioBecomingNoisy}
            onBuffer={state => {
              if (!eventIsCurrent()) return;

              bufferingRef.current = state.isBuffering;
              setBuffering(state.isBuffering);
            }}
            onLoad={state => {
              if (!eventIsCurrent()) return;

              logRuntime('info', 'player.stream.ready');
              setDuration(state.duration);
              if (session.current) {
                session.current.duration = state.duration;
                checkpoint();
              }
              setLoading(false);
              if (
                resumePositionRef.current > 0 &&
                resumePositionRef.current < state.duration
              ) {
                const target = resumePositionRef.current;
                if (session.current) session.current.position = target;
                setPosition(target);
                player.current?.seek(target);
              }
              resumePositionRef.current = 0;
            }}
            onProgress={state => {
              if (!eventIsCurrent()) return;

              if (session.current) {
                session.current.position = state.currentTime;
                if (Date.now() - lastCheckpoint.current >= 5000) checkpoint();
              }
              if (!seeking) setPosition(state.currentTime);
            }}
            onEnd={() => {
              if (!eventIsCurrent()) return;

              if (session.current) {
                clearTrackResume(
                  session.current.video.bvid,
                  session.current.cid,
                );
                session.current.position = session.current.duration;
                const previous = session.current;
                finishSession();
                session.current = {
                  ...previous,
                  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                  position: 0,
                  updatedAt: Date.now(),
                };
              }
              setPosition(0);
              if (repeatMode === 'track') return;
              const next = adjacentInOrder(
                order,
                queueIndex,
                1,
                repeatMode === 'queue' ? 'queue' : 'off',
              );
              if (next === null) {
                setEnded(true);
                player.current?.seek(0);
                setPaused(true);
              } else if (next === queueIndex) {
                player.current?.seek(0);
                setPaused(false);
              } else if (!playQueueItem(next)) {
                setEnded(true);
                player.current?.seek(0);
                setPaused(true);
              }
            }}
            onError={event => {
              if (!eventIsCurrent()) return;
              failSource.current(playbackErrorMessage(event.error));
            }}
          />
        </>
      ) : null}
    </PlaybackContext.Provider>
  );
}

function usePlayback() {
  const context = useContext(PlaybackContext);
  if (!context) throw new Error('播放器未初始化');
  return context;
}

function WidePlayerComments({ navigation, bvid, visible, onClose }: {
  navigation: Pick<StackScreenProps<Routes, 'Comments'>['navigation'], 'navigate' | 'push' | 'goBack'>;
  bvid: string;
  visible: boolean;
  onClose: () => void;
}) {
  const { colors } = usePaperTheme();
  const insets = useSafeAreaInsets();
  const [loaded, setLoaded] = useState(false);
  const [reply, setReply] = useState<number>();
  const progress = useSharedValue(0);
  const panelWidth = useSharedValue(0);
  useEffect(() => {
    if (visible) setLoaded(true);
    else setReply(undefined);
    progress.value = withTiming(visible ? 1 : 0, { duration: visible ? 300 : 220, easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic) });
  }, [visible, progress]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: progress.value === 0 ? 0 : 1, transform: [{ translateX: (1 - progress.value) * panelWidth.value }] }));
  return (
    <Animated.View style={[styles.playerWideComments, { backgroundColor: colors.elevation.level1, bottom: insets.bottom }, animatedStyle]} pointerEvents={visible ? 'auto' : 'none'} accessibilityElementsHidden={!visible} importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'} onLayout={event => { panelWidth.value = event.nativeEvent.layout.width; }}>
      {loaded ? <>
        <View style={{ flex: 1, display: reply === undefined ? 'flex' : 'none' }}>
          <CommentsContent navigation={navigation} bvid={bvid} embedded onBack={onClose} onClose={onClose} onOpenReply={setReply} />
        </View>
        {reply !== undefined ? <CommentsContent key={reply} navigation={navigation} bvid={bvid} root={reply} embedded onBack={() => setReply(undefined)} onClose={onClose} /> : null}
      </> : null}
    </Animated.View>
  );
}

function SubtitleEmptyState({ hasTrack, loggedIn }: { hasTrack: boolean; loggedIn: boolean }) {
  const { colors } = usePaperTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 }}>
      <PaperText style={{ textAlign: 'center' }}>{hasTrack ? '这份字幕暂无内容，可尝试切换其他字幕' : '此视频暂无可用字幕'}</PaperText>
      {!loggedIn ? <PaperText variant="bodySmall" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>部分字幕需要先在「我的」登录 B 站账号</PaperText> : null}
    </View>
  );
}

function SubtitleStatus({ loading, onRetry }: { loading: boolean; onRetry: () => void }) {
  return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 }}>
    {loading ? <><ActivityIndicator /><PaperText>正在加载字幕…</PaperText></> : <><PaperText>字幕加载失败，播放不受影响</PaperText><PaperButton onPress={onRetry}>重试</PaperButton></>}
  </View>;
}

function Player({ navigation, route }: StackScreenProps<Routes, 'Player'>) {
  const playerQueueVisible = useSyncExternalStore(subscribePlayerQueue, readPlayerQueueVisible, readPlayerQueueVisible);
  const { isTwoPane } = useResponsiveLayout();
  const playbackInsets = useSafeAreaInsets();
  const [playbackArea, setPlaybackArea] = useState({ width: 0, height: 0 });
  const compactPlayback = isCompactSize({ width: playbackArea.width, height: playbackArea.height - playbackInsets.bottom });
  const [wideCommentsOpen, setWideCommentsOpen] = useState(false);
  const [readerAreaHeight, setReaderAreaHeight] = useState(0);
  const pureWhite = usePureWhiteBackground();
  const playerColors = usePaperTheme().colors;
  const activeSuit = useSyncExternalStore(subscribeInstalledSuits, readActiveSuit, readActiveSuit);
  const sliderIndex = useSyncExternalStore(subscribeInstalledSuits, readActiveSliderIndex, readActiveSliderIndex);
  const thumbUpIndex = useSyncExternalStore(subscribeInstalledSuits, () => readActiveDecorationIndex('thumbup'), () => readActiveDecorationIndex('thumbup'));
  const [thumbUpAnimation, setThumbUpAnimation] = useState<string>();
  const [burst, setBurst] = useState<string>();
  const dismissBurst = useCallback(() => setBurst(undefined), []);

  useEffect(() => {
    let active = true;
    setThumbUpAnimation(undefined);
    setBurst(undefined);
    if (activeSuit && !pureWhite && thumbUpIndex >= 0) {
      void readSuitThumbUpAnimation(activeSuit, thumbUpIndex).then(value => { if (active) setThumbUpAnimation(value); });
    }

    return () => { active = false; };
  }, [activeSuit, pureWhite, thumbUpIndex]);
  const [skinThumb, setSkinThumb] = useState<SuitSliderThumb>({});

  useEffect(() => {
    let active = true;
    setSkinThumb({});

    if (!activeSuit || pureWhite) return;
    void readSuitSliderThumb(activeSuit, sliderIndex).then(value => { if (active) setSkinThumb(value); });

    return () => { active = false; };
  }, [activeSuit, sliderIndex, pureWhite]);


  const backgroundStyle = useSyncExternalStore(
    subscribePlayerBackgroundStyle,
    readPlayerBackgroundStyle,
    readPlayerBackgroundStyle,
  );
  const verbatimLyrics = useSyncExternalStore(
    subscribeLyricAppearance,
    readVerbatimLyrics,
    readVerbatimLyrics,
  );
  const oldSchoolLyrics = useSyncExternalStore(
    subscribeLyricAppearance,
    readOldSchoolLyrics,
    readOldSchoolLyrics,
  );
  const initialVideo = route.params.video;
  const playback = usePlayback();
  const {
    video: currentVideo,
    setVideo,
    queue,
    setQueue,
    updateQueueMetadata,
    queueIndex,
    setQueueIndex,
    playQueueItem,
    order,
    shuffle,
    setShuffle,
    parts,
    setParts,
    selected,
    setSelected,
    selectedVideo,
    requestedPart,
    setError,
    paused,
    setPaused,
    showPlay,
    togglePlayback,
    restartPlayback,
    repeatMode,
    setRepeatMode,
    mode,
    setMode,
    speed,
    setSpeed,
    sleepEndTime,
    setSleepEndTime,
    duration,
    position,
    setPosition,
    setSeeking,
    error,
    loading,
    retryPlayback,
    changeAudioQuality,
    setOfflineOnly,
    offlineOnly,
    player,
    url,
  } = playback;

  useEffect(() => {
    const requestedQueue = route.params.queue;
    const cid = route.params.cid;
    const requestedIndex = requestedQueue?.length
      ? findQueueTrack(requestedQueue, initialVideo.bvid, cid)
      : undefined;
    if (requestedIndex === -1) {
      playback.setQueueError('播放队列中找不到指定的歌曲或分 P');
      return;
    }
    if (requestedQueue?.length || currentVideo?.bvid !== initialVideo.bvid) {
      setMode(
        resolvePlayerMode(
          route.params.playerPreference,
          readDefaultPlayerMode(),
        ),
      );
    }
    if (
      requestedQueue?.length ||
      cid !== undefined ||
      currentVideo?.bvid !== initialVideo.bvid
    ) {
      setOfflineOnly(!!route.params.offline);
    }
    if (cid !== undefined) {
      if (
        currentVideo?.bvid === initialVideo.bvid &&
        selectedVideo.current === initialVideo.bvid
      ) {
        const part =
          findHistoryPart(parts, cid) ??
          (route.params.offline
            ? downloads
                .snapshot()
                .find(
                  task =>
                    task.video.bvid === initialVideo.bvid &&
                    task.part.cid === cid &&
                    task.state === 'completed',
                )?.part
            : undefined);
        if (!part) {
          setError('历史分 P 已不可用');
          return;
        }
        if (route.params.offline) {
          if (!findHistoryPart(parts, cid))
            setParts([...parts, part].sort((a, b) => a.page - b.page));
          setPaused(false);
          setSelected({ ...part });
        } else if (selected?.cid === cid) {
          player.current?.seek(0);
          setPosition(0);
          setPaused(false);
        } else {
          setPaused(false);
          setSelected(part);
        }
      } else {
        requestedPart.current = {
          bvid: initialVideo.bvid,
          cid,
          offline: route.params.offline,
        };
      }
    }

    if (
      currentVideo?.bvid === initialVideo.bvid &&
      !route.params.preservePlayback &&
      !url && !loading && !!error &&
      (cid === undefined || selectedVideo.current !== initialVideo.bvid || selected?.cid === cid)
    ) {
      retryPlayback();
    }

    if (requestedQueue?.length) {
      setQueue(requestedQueue);
      setPaused(false);
      if (currentVideo?.bvid === initialVideo.bvid) {
        player.current?.seek(0);
        setPosition(0);
      }
      setQueueIndex(requestedIndex ?? 0);
      setVideo(resolveTrackMetadata(initialVideo));
    } else {
      if (currentVideo?.bvid !== initialVideo.bvid) {
        setQueue([initialVideo]);
        setQueueIndex(0);
        setPaused(false);
        setVideo(resolveTrackMetadata(initialVideo));
      }
    }
  }, [
    route.key,
    initialVideo,
    route.params.queue,
    route.params.cid,
    route.params.offline,
    route.params.preservePlayback,
    setQueue,
    setQueueIndex,
    setVideo,
  ]);
  const video = currentVideo ?? initialVideo;
  const currentPart = selectedVideo.current === video.bvid ? selected : undefined;
  const readCurrentDownloadState = () => !!currentPart && downloads.snapshot().some(task =>
    task.state === 'completed' && task.video.bvid === video.bvid && task.part.cid === currentPart.cid,
  );
  const currentTrackDownloaded = useSyncExternalStore(downloads.subscribe, readCurrentDownloadState, readCurrentDownloadState);
  useEffect(() => { setWideCommentsOpen(false); }, [video.bvid, isTwoPane]);
  const [trackTitleExpanded, setTrackTitleExpanded] = useState(false);
  useEffect(() => setTrackTitleExpanded(false), [video.bvid, selected?.cid]);
  const previousMetadataPart = useRef<{ bvid: string; cid: number } | null>(null);
  useEffect(() => {
    if (!currentVideo || !selected || selectedVideo.current !== currentVideo.bvid) return;
    const previous = previousMetadataPart.current;
    const oldEdit = previous?.bvid === currentVideo.bvid && previous.cid !== selected.cid
      ? readTrackMetadata(currentVideo.bvid, previous.cid)
      : selected.page !== 1 ? readTrackMetadata(currentVideo.bvid) : null;
    const nextEdit = readTrackMetadata(currentVideo.bvid, selected.cid);
    const metadata = metadataForPartSwitch({ title: currentVideo.title, cover: currentVideo.pic ?? null }, oldEdit, nextEdit);
    previousMetadataPart.current = { bvid: currentVideo.bvid, cid: selected.cid };

    if (currentVideo.title !== metadata.title || currentVideo.pic !== (metadata.cover ?? undefined)) {
      setVideo({ ...currentVideo, title: metadata.title, pic: metadata.cover ?? undefined });
    }
  }, [currentVideo?.bvid, selected?.cid]);
  const [authorLoading, setAuthorLoading] = useState(false);
  const [authorError, setAuthorError] = useState('');
  const authorRequestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setAuthorLoading(false);
    setAuthorError('');

    return () => {
      authorRequestRef.current?.abort();
      authorRequestRef.current = null;
    };
  }, [video.bvid]);

  const openVideoAuthor = async () => {
    if (authorRequestRef.current) return;

    const controller = new AbortController();
    authorRequestRef.current = controller;
    setAuthorLoading(true);
    setAuthorError('');
    try {
      const resolved = video.mid ? video : await getVideo(video.bvid, controller.signal);

      if (controller.signal.aborted) return;
      if (!resolved.mid) throw new Error('无法获取作者信息');
      navigation.navigate('Uploader', { user: { mid: resolved.mid, uname: resolved.author } });
    } catch (cause) {
      if (!controller.signal.aborted) setAuthorError(cause instanceof Error ? cause.message : '获取作者信息失败');
    } finally {
      if (authorRequestRef.current === controller) {
        authorRequestRef.current = null;
        setAuthorLoading(false);
      }
    }
  };

  const [videoLiked, setVideoLiked] = useState(false);
  const [likePending, setLikePending] = useState(false);
  const [likeError, setLikeError] = useState('');
  const likeGeneration = useRef(0);
  const likeRequest = useRef<AbortController | null>(null);
  const likeBusy = useRef(false);
  useFocusEffect(useCallback(() => {
    const generation = ++likeGeneration.current;
    const controller = new AbortController();
    likeRequest.current = controller;
    likeBusy.current = false;
    setLikePending(false);
    setVideoLiked(false);
    setLikeError('');
    if (readBilibiliCookie()) {
      setLikePending(true);
      void getVideoLike(video.bvid, controller.signal)
        .then(value => { if (!controller.signal.aborted && likeGeneration.current === generation) setVideoLiked(value); })
        .catch(() => { if (!controller.signal.aborted && likeGeneration.current === generation) setLikeError('无法获取点赞状态'); })
        .finally(() => { if (!controller.signal.aborted && likeGeneration.current === generation) setLikePending(false); });
    }
    return () => { controller.abort(); if (likeRequest.current === controller) likeRequest.current = null; likeGeneration.current++; };
  }, [video.bvid]));

  const toggleVideoLike = () => {
    if (likeBusy.current || likePending) return;
    if (!readBilibiliCookie()) { setLikeError('请先登录 B 站账号'); return; }
    if (!videoLiked && thumbUpAnimation) setBurst(thumbUpAnimation);
    likeRequest.current?.abort();
    const generation = ++likeGeneration.current;
    const next = !videoLiked;
    likeBusy.current = true;
    setLikePending(true);
    setLikeError('');
    void setVideoLike(video.bvid, next)
      .then(() => { if (likeGeneration.current === generation) setVideoLiked(next); })
      .catch((cause: Error) => { if (likeGeneration.current === generation) setLikeError(cause.message || '点赞操作失败'); })
      .finally(() => { if (likeGeneration.current === generation) { likeBusy.current = false; setLikePending(false); } });
  };
  const [offlineCover, setOfflineCover] = useState<string>();
  useEffect(() => {
    let active = true;
    let generation = 0;
    const load = () => {
      const current = ++generation;
      if (!offlineOnly || !selected) { setOfflineCover(undefined); return; }
      void getCachedCoverUri(video, selected).then(uri => { if (active && current === generation) setOfflineCover(uri); }).catch(() => { if (active && current === generation) setOfflineCover(undefined); });
    };
    setOfflineCover(undefined);
    load();
    const unsubscribe = subscribeCachedCovers(load);
    return () => { active = false; unsubscribe(); };
  }, [video.bvid, selected?.cid, offlineOnly]);
  const [chapterDialog, setChapterDialog] = useState(false);
  const [chapterRetry, setChapterRetry] = useState(0);
  const [chapterData, setChapterData] = useState<{
    key: string;
    points: VideoViewPoint[];
    tracks: BilibiliSubtitleTrack[];
  }>();
  const [chapterState, setChapterState] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const chapterKey =
    selected && selectedVideo.current === video.bvid
      ? `${video.bvid}:${selected.cid}`
      : '';
  useEffect(() => {
    if (mode !== 'podcast' || !chapterKey || !selected) return;
    const controller = new AbortController();
    setChapterData(undefined);
    setChapterState('loading');
    getVideoPlayerInfo(video.bvid, selected.cid, controller.signal)
      .then(info => {
        if (!controller.signal.aborted) {
          setChapterData({
            key: chapterKey,
            points: Array.isArray(info.view_points) ? info.view_points : [],
            tracks: (info.subtitle?.subtitles ?? []).filter(
              track => !!track.subtitle_url,
            ),
          });
          setChapterState('ready');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setChapterState('error');
      });
    return () => controller.abort();
  }, [mode, chapterKey, chapterRetry]);
  const chapters = useMemo(
    () =>
      normalizeChapters(
        chapterData?.key === chapterKey ? chapterData.points : [],
        duration || selected?.duration || 0,
      ),
    [chapterData, chapterKey, duration, selected?.duration],
  );
  const [scrubPosition, setScrubPosition] = useState<number | null>(null);
  useEffect(() => {
    setScrubPosition(null);
    setSeeking(false);
  }, [chapterKey]);
  const displayedPosition = scrubPosition ?? position;
  const currentChapter = chapterIndexAt(chapters, displayedPosition);
  const markers = useMemo(
    () => (mode === 'podcast' ? chapterBoundaries(chapters, duration) : []),
    [chapters, duration, mode],
  );
  const [playerPage, setPlayerPage] = useState<0 | 1>(0);
  const playerPageProgress = useSharedValue(0);
  const showSubtitles = playerPage === 1 && mode === 'podcast';
  const showPlayerLyrics = playerPage === 1 && mode === 'music';
  useEffect(() => {
    if (isTwoPane || mode === 'podcast') { setPlayerPage(0); playerPageProgress.set(0); }
  }, [isTwoPane, mode, playerPageProgress]);
  const [subtitlePicker, setSubtitlePicker] = useState(false);
  useEffect(() => { setSubtitlePicker(false); }, [chapterKey]);
  useEffect(() => {
    if (mode !== 'podcast' || (!isTwoPane && !showSubtitles)) setSubtitlePicker(false);
  }, [mode, isTwoPane, showSubtitles]);
  const [subtitleExporting, setSubtitleExporting] = useState(false);
  const [subtitleExportMessage, setSubtitleExportMessage] = useState('');
  const [subtitleSelection, setSubtitleSelection] = useState<{
    key: string;
    id: string;
  }>();
  const [subtitleLanguage, setSubtitleLanguage] = useState(() =>
    storage.getString('player.podcastSubtitleLanguage'),
  );
  const subtitleTracks =
    chapterData?.key === chapterKey ? chapterData.tracks : [];
  const selectedSubtitle =
    (subtitleSelection?.key === chapterKey
      ? subtitleTracks.find(
          track => (track.id_str ?? String(track.id)) === subtitleSelection.id,
        )
      : undefined) ?? selectSubtitle(subtitleTracks, subtitleLanguage);
  const subtitleUrl = selectedSubtitle?.subtitle_url;
  const [subtitleData, setSubtitleData] = useState<{
    url: string;
    body: import('./bilibili').BilibiliSubtitleBody;
  }>();
  const [subtitleState, setSubtitleState] = useState<
    'loading' | 'ready' | 'error'
  >('loading');
  const [subtitleRetry, setSubtitleRetry] = useState(0);
  useEffect(() => {
    if (mode !== 'podcast' || (!showSubtitles && !isTwoPane) || !subtitleUrl) return;
    const controller = new AbortController();
    setSubtitleData(undefined);
    setSubtitleState('loading');
    getSubtitle(subtitleUrl, controller.signal)
      .then(body => {
        if (!controller.signal.aborted) {
          setSubtitleData({ url: subtitleUrl, body });
          setSubtitleState('ready');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setSubtitleState('error');
      });
    return () => controller.abort();
  }, [mode, showSubtitles, isTwoPane, chapterKey, subtitleUrl, subtitleRetry]);
  const subtitles = useMemo(
    () =>
      subtitleLinesForSelection(subtitleData, subtitleUrl),
    [subtitleData, subtitleUrl],
  );

  const [speedDialog, setSpeedDialog] = useState(false);
  const [songShareDialog, setSongShareDialog] = useState(false);
  const [lyricsShareDialog, setLyricsShareDialog] = useState(false);
  const [qualityDialog, setQualityDialog] = useState(false);
  const [qualityMessage, setQualityMessage] = useState('');
  const [playerQuality, setPlayerQuality] = useState(readAudioQuality);
  const qualityCookie = useSyncExternalStore(subscribeBilibiliCookie, readBilibiliCookie, readBilibiliCookie);
  const [qualityAccountState, setQualityAccountState] = useState(() => ({ cookie: qualityCookie, ...resolveQualityAccount(!!qualityCookie) }));
  const qualityAccount = qualityAccountState.cookie === qualityCookie ? qualityAccountState : resolveQualityAccount(!!qualityCookie);
  const [qualityAccountLoading, setQualityAccountLoading] = useState(false);
  useEffect(() => {
    if (!qualityDialog) return;
    const controller = new AbortController();

    setPlayerQuality(readAudioQuality());
    setQualityAccountState({ cookie: qualityCookie, ...resolveQualityAccount(!!qualityCookie) });
    if (qualityCookie) {
      setQualityAccountLoading(true);
      getAccount(controller.signal)
        .then(account => {
          if (!controller.signal.aborted && readBilibiliCookie() === qualityCookie)
            setQualityAccountState({ cookie: qualityCookie, ...resolveQualityAccount(true, account) });
        })
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted) setQualityAccountLoading(false);
        });
    } else setQualityAccountLoading(false);

    return () => controller.abort();
  }, [qualityDialog, qualityCookie]);
  const [sleepDialog, setSleepDialog] = useState(false);
  const [metadataVisible, setMetadataVisible] = useState(false);
  useEffect(() => { setMetadataVisible(false); }, [video.bvid, selected?.cid]);
  const [modeSwitch, setModeSwitch] = useState<'music' | 'podcast' | null>(null);
  const [playerDialogMessage, setPlayerDialogMessage] = useState('');
  const [playlistTrack, setPlaylistTrack] = useState<VideoResult | null>(null);
  const [remoteFolders, setRemoteFolders] = useState<VideoFavoriteFolder[]>();
  const remoteGeneration = useRef(0);
  const remoteRequest = useRef<AbortController | null>(null);
  const [remoteError, setRemoteError] = useState('');
  const [remoteDialog, setRemoteDialog] = useState(false);
  const [remoteSelection, setRemoteSelection] = useState<number[]>([]);
  const [remoteSaving, setRemoteSaving] = useState(false);
  const remoteBusy = useRef(false);
  useEffect(() => {
    remoteGeneration.current += 1;
    remoteRequest.current?.abort();
    setRemoteFolders(undefined);
    setRemoteDialog(false);
    setRemoteError('');
    return () => {
      remoteGeneration.current += 1;
      remoteRequest.current?.abort();
    };
  }, [video.bvid]);
  const [lyricsEditor, setLyricsEditor] = useState<{ key: string; initialValue: ReturnType<typeof readLyrics> } | null>(null);
  const [lyricEditMessage, setLyricEditMessage] = useState('');
  const [lyrics, setLyrics] = useState(() => readLyrics(video.bvid));
  const [lyricsError, setLyricsError] = useState('');
  const [lyricQuery, setLyricQuery] = useState(video.title);
  const [lyricResults, setLyricResults] = useState<LyricCandidate[] | null>(
    null,
  );
  const [lyricLoading, setLyricLoading] = useState(false);
  const [lyricSearchVisible, setLyricSearchVisible] = useState(false);
  const [lyricFetching, setLyricFetching] = useState(false);
  const [lyricSource, setLyricSource] = useState(readLyricSource);
  const lyricRequest = useRef<AbortController | null>(null);
  const lyricGeneration = useRef(0);
  // 首个分 P 沿用旧版本以 BV 号存储的歌词，其余分 P 使用独立键。
  const lyricKey =
    selected && selectedVideo.current === video.bvid
      ? selected.cid === parts[0]?.cid
        ? video.bvid
        : `${video.bvid}.${selected.cid}`
      : undefined;

  const currentLyricKey = useRef(lyricKey);

  useLayoutEffect(() => {
    currentLyricKey.current = lyricKey;
  }, [lyricKey]);

  const openLyricsEditor = () => {
    if (lyricKey) setLyricsEditor({ key: lyricKey, initialValue: { ...lyrics } });
  };

  const closeLyricsEditor = useCallback(() => setLyricsEditor(null), []);

  const commitLyricsEditor = useCallback((draft: LyricsDraft | null) => {
    if (!lyricsEditor || lyricsEditor.key !== currentLyricKey.current) return;

    const next = draft
      ? { ...draft, offset: lyricsEditor.initialValue.offset, manualSkip: false }
      : { lrc: '', tlyric: '', romalrc: '', offset: 0, manualSkip: true };

    saveLyrics(lyricsEditor.key, next);
    lyricRequest.current?.abort();
    lyricGeneration.current += 1;
    setLyricLoading(false);
    setLyrics(next);
    setLyricsError('');
    setLyricsEditor(null);
    setLyricEditMessage(draft ? '歌词保存成功' : '歌词已清除');
  }, [lyricsEditor]);

  const saveLyricsEditor = useCallback((draft: LyricsDraft) => commitLyricsEditor(draft), [commitLyricsEditor]);
  const clearLyricsEditor = useCallback(() => commitLyricsEditor(null), [commitLyricsEditor]);

  useEffect(() => {
    const generation = ++lyricGeneration.current;
    lyricRequest.current?.abort();
    const saved = lyricKey
      ? readLyrics(lyricKey)
      : { lrc: '', tlyric: '', romalrc: '', offset: 0 };
    setLyrics(saved);
    setLyricsEditor(null);
    setLyricOffsetVisible(false);
    setLyricSearchVisible(false);
    setLyricFetching(false);
    setLyricsError('');
    setLyricQuery(selected?.part || video.title);
    setLyricResults(null);
    setLyricLoading(false);
    const cleanup = () => {
      lyricGeneration.current += 1;
      lyricRequest.current?.abort();
    };
    if (!lyricKey || saved.manualSkip || saved.lrc.trim() || !selected) return cleanup;
    const controller = new AbortController();
    lyricRequest.current = controller;
    setLyricLoading(true);
    (async () => {
      const recognized = await getRecognizedMusicName(
        video.bvid,
        selected.cid,
        controller.signal,
      ).catch(() => undefined);
      if (controller.signal.aborted) return;
      const keyword =
        recognized ||
        cleanLyricKeyword(parts.length > 1 ? selected.part : video.title);
      const fetched = await getBestLyrics(
        keyword,
        selected.duration ?? 0,
        readLyricSource(),
        controller.signal,
      );
      if (controller.signal.aborted || generation !== lyricGeneration.current)
        return;
      const next = { ...fetched, offset: readLyrics(lyricKey).offset };
      saveLyrics(lyricKey, next);
      setLyrics(next);
    })()
      .catch(cause => {
        if (
          !controller.signal.aborted &&
          generation === lyricGeneration.current
        )
          setLyricsError(
            cause instanceof Error ? cause.message : '歌词获取失败',
          );
      })
      .finally(() => {
        if (
          !controller.signal.aborted &&
          generation === lyricGeneration.current
        )
          setLyricLoading(false);
      });
    return cleanup;
  }, [lyricKey, video.bvid, video.title, selected?.cid]);
  const lines = useMemo(() => {
    try {
      return parseAndMergeLyrics(lyrics);
    } catch {
      return [];
    }
  }, [lyrics]);
  const runLyricRequest = async (
    action: (signal: AbortSignal) => Promise<void>,
  ) => {
    lyricRequest.current?.abort();
    const controller = new AbortController();
    lyricRequest.current = controller;
    const generation = ++lyricGeneration.current;
    setLyricLoading(true);
    setLyricsError('');
    try {
      await action(controller.signal);
    } catch (cause) {
      if (!controller.signal.aborted && generation === lyricGeneration.current)
        setLyricsError(cause instanceof Error ? cause.message : '歌词请求失败');
    } finally {
      if (!controller.signal.aborted && generation === lyricGeneration.current)
        setLyricLoading(false);
    }
  };
  const searchPlayerLyrics = () => {
    if (lyricFetching) return;
    const query = lyricQuery.trim();
    if (!query) { setLyricsError('请输入歌曲名'); return; }
    void runLyricRequest(async signal => {
      setLyricResults([]);
      await searchAllLyrics(query, signal, results => {
        if (!signal.aborted) setLyricResults(previous => [...(previous ?? []), ...results]);
      });
    });
  };
  const selectPlayerLyric = (item: LyricCandidate, closeDialog = false) => {
    if (!lyricKey || lyricFetching) return;
    setLyricFetching(true);
    const request = runLyricRequest(async signal => {
      const fetched = await getCandidateLyrics(item, signal);
      if (signal.aborted) return;
      const next = { ...fetched, offset: readLyrics(lyricKey).offset };
      saveLyrics(lyricKey, next);
      setLyrics(next);
      setLyricResults(null);
      setLyricsEditor(null);
      if (closeDialog) setLyricSearchVisible(false);
    });
    const generation = lyricGeneration.current;
    void request.finally(() => {
      if (generation === lyricGeneration.current) setLyricFetching(false);
    });
  };
  const openLyricSearch = () => {
    lyricRequest.current?.abort();
    lyricGeneration.current += 1;
    setLyricLoading(false);
    setLyricFetching(false);
    setLyricQuery(video.title);
    setLyricResults(null);
    setLyricsError('');
    setLyricSearchVisible(true);
  };
  const closeLyricSearch = () => {
    lyricRequest.current?.abort();
    lyricGeneration.current += 1;
    setLyricLoading(false);
    setLyricSearchVisible(false);
  };
  const openPlayerRemoteFolders = () => {
                setRemoteDialog(true);
                remoteRequest.current?.abort();
                const controller = new AbortController();
                remoteRequest.current = controller;
                const generation = ++remoteGeneration.current;
                setRemoteFolders(undefined);
                setRemoteError('');
                getAccount(controller.signal)
                  .then(account => {
                    if (!account.isLogin) throw new Error('请先登录 B 站账号');
                    return getVideoFavoriteFolders(
                      account.mid,
                      video.bvid,
                      controller.signal,
                    );
                  })
                  .then(folders => {
                    if (
                      !controller.signal.aborted &&
                      generation === remoteGeneration.current
                    )
                      { setRemoteFolders(folders); setRemoteSelection(folders.filter(folder => folder.fav_state === 1).map(folder => folder.id)); }
                  })
                  .catch((cause: Error) => {
                    if (
                      !controller.signal.aborted &&
                      generation === remoteGeneration.current
                    )
                      setRemoteError(cause.message);
                  });
  };
  const [showPlayerActions, setShowPlayerActions] = useState(false);
  const [showLyricTools, setShowLyricTools] = useState(false);
  const [lyricMenuVisible, setLyricMenuVisible] = useState(false);
  const [lyricOffsetVisible, setLyricOffsetVisible] = useState(false);
  const [preferredLyricType, setPreferredLyricType] = useState<'translation' | 'romaji'>('translation');
  useEffect(() => {
    if (route.params.openQueue) {
      openPlayerQueue();
      navigation.setParams({ openQueue: false });
    }
  }, [route.params.openQueue, navigation]);
  const readerHeight = readerAreaHeight;
  const { height: playerHeight } = useWindowDimensions();
  const lyricsLayout = playerReaderLayout(readerHeight, playbackInsets.bottom, playerHeight, isTwoPane);
  const lyricFadeHeight = !pureWhite && backgroundStyle === 'fluid' && lyricsLayout.showControls ? lyricsLayout.overlayHeight : 60;
  const skipPlayer = (direction: -1 | 1) => {
          if (mode === 'podcast') {
            const target = Math.max(0, Math.min(Math.max(0, duration - 0.001), position + direction * 15));
            player.current?.seek(target);
            setPosition(target);
            return;
          }
          const next = adjacentInOrder(order, queueIndex, direction, repeatMode);
          if (next === null) return;
          if (next === queueIndex) restartPlayback();
          else playQueueItem(next);
          };
  const renderSlider = (showChapterTitle = true) => (<PlayerSlider showChapterTitle={showChapterTitle} trackKey={`${video.bvid}:${selected?.cid ?? ''}`} position={displayedPosition} duration={duration} playing={!paused && !loading && !playback.buffering} speed={speed} podcast={mode === 'podcast'} pureWhite={pureWhite} markers={markers} chapterTitle={currentChapter >= 0 ? chapters[currentChapter].title : ''} thumb={skinThumb} onScrub={setScrubPosition} onSeeking={setSeeking} onSeek={time => { player.current?.seek(time); setPosition(time); }} />);
  const renderControls = (compact: boolean, marginTop?: number) => (<PlaybackControls compact={compact} marginTop={marginTop} podcast={mode === 'podcast'} showPlay={showPlay} paused={paused} loading={loading || playback.buffering} canSeek={!!url && Number.isFinite(duration) && duration > 0} onToggle={togglePlayback} onSkip={skipPlayer} />);
  const mainPlayback = (<View style={isTwoPane ? styles.playerWidePlayback : styles.playerSingleColumn} onLayout={({ nativeEvent }) => setPlaybackArea(nativeEvent.layout)}>
        <View style={{ flex: 1, minHeight: 0, justifyContent: 'center' }}>
        <PlayerArtwork title={video.title} cover={offlineCover ?? video.pic} podcast={mode === 'podcast'} pureWhite={pureWhite} onPress={isTwoPane ? undefined : () => setPlayerPage(1)} />
        <View style={[styles.playerTrackRow, { paddingHorizontal: 24 }]}>
          <View style={[styles.listText, { marginRight: 8 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={video.title} onPress={() => setTrackTitleExpanded(value => !value)}>
              <PaperText variant="titleLarge" numberOfLines={trackTitleExpanded ? 3 : 1} style={{ fontWeight: 'bold', color: playerColors.onSurface }}>{video.title}</PaperText>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`查看 ${video.author} 的作品`} onPress={() => void openVideoAuthor()}>
              <PaperText testID="player-artist" variant="bodyMedium" numberOfLines={1} style={{ color: playerColors.onSurfaceVariant }}>{video.author}</PaperText>
            </Pressable>
          </View>
          <View>
            {burst ? <ThumbUpBurst base64={burst} onFinish={dismissBurst} /> : null}
            <SourceIconButton testID="player-thumb-up" accessibilityLabel={videoLiked ? '取消点赞视频' : '点赞视频'} icon={videoLiked ? 'heart' : 'heart-outline'} size={24} iconColor={videoLiked ? playerColors.error : playerColors.onSurfaceVariant} disabled={likePending} onPress={toggleVideoLike} />
          </View>
        </View>
        </View>
        <View style={{ flexShrink: 0, paddingTop: 8, paddingHorizontal: 24, paddingBottom: playbackInsets.bottom + (compactPlayback ? 8 : 20) }}>
        {playback.queueError && !playerQueueVisible ? <Text accessibilityRole="alert" style={styles.body}>{playback.queueError}</Text> : null}
        {error ? (
          <View style={styles.playerErrorRow}>
            <Text accessibilityRole="alert" style={[styles.body, styles.listText]}>{error}</Text>
            <PaperButton onPress={retryPlayback}>重试播放</PaperButton>
          </View>
        ) : null}
        {renderSlider()}
        {renderControls(compactPlayback)}
        <View style={[styles.playerSecondaryControls, { gap: compactPlayback ? 12 : 32, marginTop: compactPlayback ? 4 : 12 }]}>
          {mode === 'podcast' ? <>
            <SourceIconButton icon="speedometer" size={24} iconColor={playerColors.onSurfaceVariant} accessibilityLabel={`倍速，当前 ${speed} 倍`} onPress={() => setSpeedDialog(true)} />
            <SourceIconButton icon="timer-outline" size={24} iconColor={playerColors.onSurfaceVariant} accessibilityLabel="定时关闭" onPress={() => setSleepDialog(true)} />
            <SourceIconButton icon="book-open-page-variant-outline" size={24} iconColor={playerColors.onSurfaceVariant} accessibilityLabel="打开章节列表" onPress={() => setChapterDialog(true)} />
          </> : <>
            <SourceIconButton icon={shuffle ? 'shuffle-variant' : 'shuffle-disabled'} size={24} iconColor={shuffle ? playerColors.primary : playerColors.onSurfaceVariant} accessibilityLabel={shuffle ? '关闭随机播放' : '开启随机播放'} onPress={() => { const next = !shuffle; saveShuffle(next); setShuffle(next); }} />
            <SourceIconButton icon={repeatMode === 'off' ? 'repeat-off' : repeatMode === 'track' ? 'repeat-once' : 'repeat'} size={24} iconColor={repeatMode === 'off' ? playerColors.onSurfaceVariant : playerColors.primary} accessibilityLabel={repeatMode === 'off' ? '循环关闭' : repeatMode === 'track' ? '单曲循环' : '列表循环'} onPress={() => { const next = repeatMode === 'off' ? 'track' : repeatMode === 'track' ? 'queue' : 'off'; saveRepeatMode(next); setRepeatMode(next); }} />
            <SourceIconButton icon="comment-text-outline" size={24} iconColor={isTwoPane && wideCommentsOpen ? playerColors.primary : playerColors.onSurfaceVariant} accessibilityLabel={isTwoPane && wideCommentsOpen ? '收起评论' : '打开评论'} onPress={() => { if (isTwoPane) setWideCommentsOpen(value => !value); else navigation.navigate('Comments', { bvid: video.bvid }); }} />
          </>}
          <SourceIconButton icon="format-list-bulleted" size={24} iconColor={playerColors.onSurfaceVariant} accessibilityLabel="打开播放队列" onPress={openPlayerQueue} />
        </View>
        </View>
        </View>);
  const readerPage = (
    <View style={isTwoPane ? [styles.playerWideReader, { borderLeftColor: playerColors.outlineVariant }] : { flex: 1, minHeight: 0 }} onLayout={event => setReaderAreaHeight(event.nativeEvent.layout.height)}>
      <View style={{ flex: 1 }} accessibilityElementsHidden={wideCommentsOpen && isTwoPane} importantForAccessibility={wideCommentsOpen && isTwoPane ? 'no-hide-descendants' : 'auto'}>
        <PlayerReaderLayout controlsVisible={mode === 'podcast' || !!lines.length || !!lyrics.manualSkip || (!lyricLoading && !lyricsError)} height={readerHeight} embedded={isTwoPane} podcast={mode === 'podcast'} fluid={!pureWhite && backgroundStyle === 'fluid'} tools={<Menu visible={lyricMenuVisible} onDismiss={() => setLyricMenuVisible(false)} anchor={<SourceIconButton accessibilityLabel="歌词操作" icon="dots-vertical" size={20} style={{ margin: 0 }} iconColor={playerColors.primary} onPress={() => setLyricMenuVisible(true)} />}>
                    {lyrics.tlyric && lyrics.romalrc ? <Menu.Item title={preferredLyricType === 'translation' ? '切换罗马音' : '切换翻译'} leadingIcon="translate" onPress={() => { setLyricMenuVisible(false); setPreferredLyricType(value => value === 'translation' ? 'romaji' : 'translation'); }} /> : null}
                    <Menu.Item title="编辑歌词" leadingIcon="pencil" onPress={() => { setLyricMenuVisible(false); openLyricsEditor(); }} />
                    <Menu.Item title="时间轴偏移" leadingIcon="swap-vertical-circle-outline" onPress={() => { setLyricMenuVisible(false); setLyricOffsetVisible(true); }} />
                    <Menu.Item title="歌词工具" leadingIcon="tune" onPress={() => { setLyricMenuVisible(false); setShowLyricTools(true); }} />
                  </Menu>} slider={renderSlider(mode !== 'podcast')} controls={renderControls(true, mode === 'podcast' ? 0 : 8)}>
            {mode === 'podcast' ? (
              <View style={{ flex: 1 }}>
                {!subtitles.length ? <SubtitleToolbar label={selectedSubtitle ? subtitleLabel(selectedSubtitle) : 'B 站字幕'} canSelect={!!subtitleTracks.length} onSelect={() => setSubtitlePicker(true)} /> : null}
                {chapterState === 'loading' || (subtitleUrl && subtitleState === 'loading') ? <SubtitleStatus loading onRetry={() => { setChapterRetry(value => value + 1); setSubtitleRetry(value => value + 1); }} /> : chapterState === 'error' || (subtitleUrl && subtitleState === 'error') ? <SubtitleStatus loading={false} onRetry={() => { setChapterRetry(value => value + 1); setSubtitleRetry(value => value + 1); }} /> : subtitles.length ? <SubtitleTranscript key={`${chapterKey}:${subtitleUrl}`} lines={subtitles} position={position} height={Math.max(200, readerHeight - 60)} label={selectedSubtitle ? subtitleLabel(selectedSubtitle) : 'B 站字幕'} canSelect={!!subtitleTracks.length} onSelect={() => setSubtitlePicker(true)} onSeek={time => { player.current?.seek(time); setPosition(time); }} /> : <SubtitleEmptyState hasTrack={!!selectedSubtitle} loggedIn={!!qualityCookie} />}
              </View>
            ) : (
              <View style={{ flex: 1 }}>
                {lines.length ? <LyricTimeline key={lyricKey} lines={lines} timeMs={lyricTime(position, lyrics.offset) * 1000} playing={!paused && !loading && !playback.buffering} speed={speed} active={isTwoPane || playerPage === 1} disabled={lyricOffsetVisible} endTimeMs={duration ? (duration - lyrics.offset) * 1000 : undefined} bottomFadeHeight={lyricFadeHeight} onPressBackground={isTwoPane ? undefined : () => setPlayerPage(0)} verbatim={verbatimLyrics} oldSchool={oldSchoolLyrics} preferredType={preferredLyricType} onSeek={time => { const target = lyricSeek(time, lyrics.offset); player.current?.seek(target); setPosition(target); }} /> : <LyricFallback loading={lyricLoading} message={lyrics.manualSkip ? '已跳过歌词获取，但你可以重新搜索或编辑歌词' : undefined} requestError={!lyrics.manualSkip && lyricsError ? `歌词加载失败：${lyricsError}` : undefined} bottomFadeHeight={lyricFadeHeight} lrc={lyrics.lrc} translation={lyrics.tlyric} />}

              </View>
            )}
        </PlayerReaderLayout>
      </View>
      {isTwoPane ? <WidePlayerComments key={video.bvid} navigation={navigation} bvid={video.bvid} visible={wideCommentsOpen} onClose={() => setWideCommentsOpen(false)} /> : null}
    </View>
  );
  return (
    <View style={styles.root}>
      {!pureWhite ? (
        <PlayerBackground cover={offlineCover ?? video.pic} style={backgroundStyle} playing={!paused && !loading && !playback.buffering} />
      ) : null}
      <View style={{ flex: 1, paddingTop: playbackInsets.top, paddingLeft: playbackInsets.left, paddingRight: playbackInsets.right, backgroundColor: pureWhite ? playerColors.background : undefined }}>
        <PlaylistPicker
          visible={playlistTrack !== null}
          videos={playlistTrack ? [playlistTrack] : []}
          onClose={() => setPlaylistTrack(null)}
        />
        <PlayerHeader title={video.title} status={currentTrackDownloaded ? '正在播放 (已缓存)' : '正在播放'} progress={playerPageProgress} reader={!isTwoPane && playerPage === 1} onBack={() => !isTwoPane && playerPage === 1 ? setPlayerPage(0) : navigation.goBack()} onMore={() => setShowPlayerActions(value => !value)} />
        {isTwoPane ? <View style={styles.playerWideColumns}>{mainPlayback}{readerPage}</View> : <PlayerPager page={playerPage} onSelect={setPlayerPage} progress={playerPageProgress} main={mainPlayback} reader={readerPage} mode={mode} />}
        {metadataVisible ? <TrackMetadataDialog track={video} cid={selectedVideo.current === video.bvid ? selected?.cid : undefined} firstPart={selectedVideo.current === video.bvid && selected?.page === 1} onClose={() => setMetadataVisible(false)} onSaved={(title, cover) => {
          setVideo({ ...video, title, pic: cover ?? undefined });
          updateQueueMetadata(queueIndex, title, cover);
        }} /> : null}
        <Portal>
          <Snackbar visible={!!likeError} onDismiss={() => setLikeError('')} duration={4000}>{likeError}</Snackbar>
          <SongShareDialog visible={songShareDialog} video={video} part={selectedVideo.current === video.bvid ? selected : undefined} onDismiss={() => setSongShareDialog(false)} />
          <LyricsShareDialog visible={lyricsShareDialog} lines={lines} video={video} part={selectedVideo.current === video.bvid ? selected : undefined} onDismiss={() => setLyricsShareDialog(false)} />
          <Dialog visible={qualityDialog} onDismiss={() => setQualityDialog(false)}>
            <Dialog.Title>音质</Dialog.Title>
            <Dialog.Content>
              <ScrollView style={{ maxHeight: 440 }}>
                <AudioQualityStatus playback={playback} />
                {qualityAccountLoading ? <ActivityIndicator accessibilityLabel="加载账号状态" /> :
                  <AudioQualityOptions options={visibleAudioQualities(qualityAccount.loggedIn, qualityAccount.vip)} selected={playerQuality} loggedIn={qualityAccount.loggedIn} isVip={qualityAccount.vip} onSelect={id => {
                      const result = changeAudioQuality(id);
                      setPlayerQuality(id);
                      setQualityMessage(qualityChangeMessage(result));
                  }} />}
              </ScrollView>
            </Dialog.Content>
            <Dialog.Actions>
              <PaperButton onPress={() => setQualityDialog(false)}>关闭</PaperButton>
            </Dialog.Actions>
          </Dialog>
          <Snackbar visible={!!qualityMessage} onDismiss={() => setQualityMessage('')} duration={4000}>{qualityMessage}</Snackbar>
          <Dialog
            visible={subtitlePicker}
            onDismiss={() => setSubtitlePicker(false)}
          >
            <Dialog.Title>选择字幕</Dialog.Title>
            <Dialog.Content>
              <PaperText>记住你的语言偏好；没有对应字幕时优先使用人工字幕。</PaperText>
            </Dialog.Content>
            <Dialog.ScrollArea style={{ maxHeight: 320 }}>
              <ScrollView>
                {subtitleTracks.map(track => (
                  <List.Item
                    key={track.id_str ?? String(track.id)}
                    title={subtitleLabel(track)}
                    titleNumberOfLines={3}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selectedSubtitle === track }}
                    right={props => <List.Icon {...props} icon={selectedSubtitle === track ? 'radiobox-marked' : 'radiobox-blank'} color={selectedSubtitle === track ? playerColors.primary : playerColors.onSurfaceVariant} />}
                    onPress={() => {
                      setSubtitleSelection({
                        key: chapterKey,
                        id: track.id_str ?? String(track.id),
                      });
                      setSubtitleLanguage(track.lan);
                      storage.set('player.podcastSubtitleLanguage', track.lan);
                      setSubtitlePicker(false);
                    }}
                  />
                ))}
              </ScrollView>
            </Dialog.ScrollArea>
            <Dialog.Actions>
              <PaperButton
                icon="download-outline"
                disabled={!selectedSubtitle || !subtitles.length || subtitleExporting || subtitleState !== 'ready'}
                loading={subtitleExporting}
                onPress={async () => {
                  if (subtitleExporting || !selectedSubtitle || !subtitles.length) return;
                  setSubtitleExporting(true);
                  setSubtitleExportMessage('');
                  try {
                    await exportSubtitles(subtitles, video.title, subtitleLabel(selectedSubtitle));
                    setSubtitlePicker(false);
                    setSubtitleExportMessage('字幕已导出');
                  } catch (cause) {
                    setSubtitleExportMessage(cause instanceof Error ? cause.message : '导出字幕失败');
                  } finally {
                    setSubtitleExporting(false);
                  }
                }}
              >
                导出 LRC
              </PaperButton>
              <PaperButton onPress={() => setSubtitlePicker(false)}>
                完成
              </PaperButton>
            </Dialog.Actions>
          </Dialog>
          <Snackbar visible={!!subtitleExportMessage} onDismiss={() => setSubtitleExportMessage('')} duration={4000}>{subtitleExportMessage}</Snackbar>
          <Dialog
            visible={chapterDialog}
            onDismiss={() => setChapterDialog(false)}
          >
            <Dialog.Title>章节</Dialog.Title>
            <Dialog.ScrollArea>
              {!chapterKey || chapterState === 'loading' ? (
                <Text style={styles.body}>正在加载章节…</Text>
              ) : chapterState === 'error' ? (
                <View>
                  <Text style={styles.body}>章节加载失败，播放不受影响</Text>
                  <PaperButton onPress={() => setChapterRetry(value => value + 1)}>重试</PaperButton>
                </View>
              ) : chapters.length === 0 ? (
                <Text style={styles.body}>此视频暂无章节</Text>
              ) : (
                <ChapterList
                  key={chapterKey}
                  visible={chapterDialog}
                  chapters={chapters}
                  currentIndex={currentChapter}
                  formatTime={formatDurationToHHMMSS}
                  onSelect={chapter => {
                    player.current?.seek(chapter.startSeconds);
                    setPosition(chapter.startSeconds);
                    setChapterDialog(false);
                  }}
                />
              )}
            </Dialog.ScrollArea>
            <Dialog.Actions>
              <PaperButton onPress={() => setChapterDialog(false)}>
                关闭
              </PaperButton>
            </Dialog.Actions>
          </Dialog>
          {speedDialog ? (
            <PlaybackSpeedDialog value={speed} onChange={setSpeed} onClose={() => setSpeedDialog(false)} />
          ) : null}
          {sleepDialog ? (
            <SleepTimerDialog
              endAt={sleepEndTime}
              onSet={minutes => {
                const endAt = Date.now() + minutes * 60000;

                if (!Number.isSafeInteger(endAt)) throw new Error('时间超出范围');
                setSleepEndTime(endAt);
              }}
              onCancel={() => setSleepEndTime(null)}
              onClose={() => setSleepDialog(false)}
              onMessage={setPlayerDialogMessage}
            />
          ) : null}
          {modeSwitch ? (
            <SourceAlert
              title={`切换到${modeSwitch === 'podcast' ? '播客' : '音乐'}模式？`}
              message={`仅在本次播放中使用${modeSwitch === 'podcast' ? '播客' : '音乐'}模式，不会更改歌单偏好或默认设置。重新开始播放时，将按歌单偏好或默认设置选择模式。`}
              confirmText="切换"
              onClose={() => setModeSwitch(null)}
              onConfirm={() => { setPlayerPage(0); setMode(modeSwitch); }}
            />
          ) : null}
          <Snackbar visible={!!playerDialogMessage} onDismiss={() => setPlayerDialogMessage('')}>{playerDialogMessage}</Snackbar>

        </Portal>
        <Portal>
          <PlayerFunctionalSheet visible={showPlayerActions} pureWhite={pureWhite} onDismiss={() => setShowPlayerActions(false)}>
            {performMenuAction => (<>
              <View style={styles.playerMenuHighFreqRow}>
                {mode === 'music' ? <>
                  <HighFreqButton icon="speedometer" label="倍速" testID="player-menu-speed" onPress={() => performMenuAction(() => setSpeedDialog(true))} />
                  <HighFreqButton icon="timer-outline" label="定时关闭" testID="player-menu-sleep-timer" onPress={() => performMenuAction(() => setSleepDialog(true))} />
                </> : null}
                <PlayerDownloadButton downloaded={currentTrackDownloaded} onAction={performMenuAction} onMessage={setPlayerDialogMessage} onDownload={async () => {
                  if (!currentPart) throw new Error('当前分 P 尚未加载');

                  await downloads.downloadTrack(video, currentPart);
                }} />
                {mode === 'podcast' ? <HighFreqButton icon="comment-text-outline" label="评论区" testID="player-menu-comments" onPress={() => performMenuAction(() => { if (isTwoPane) setWideCommentsOpen(true); else navigation.navigate('Comments', { bvid: video.bvid }); })} /> : null}
              </View>
              <List.Item title="切换播放器模式" left={props => <List.Icon {...props} icon="swap-horizontal" />} onPress={() => performMenuAction(() => setModeSwitch(mode === 'music' ? 'podcast' : 'music'))} />
              {mode === 'podcast' ? <>
                <List.Item title="随机播放" description={shuffle ? '开启' : '关闭'} left={props => <List.Icon {...props} icon={shuffle ? 'shuffle-variant' : 'shuffle-disabled'} color={shuffle ? playerColors.primary : playerColors.onSurfaceVariant} />} onPress={() => { const next = !shuffle; saveShuffle(next); setShuffle(next); }} />
                <List.Item title="循环模式" description={repeatMode === 'off' ? '关闭循环' : repeatMode === 'track' ? '单曲循环' : '队列循环'} left={props => <List.Icon {...props} icon={repeatMode === 'off' ? 'repeat-off' : repeatMode === 'track' ? 'repeat-once' : 'repeat'} color={repeatMode === 'off' ? playerColors.onSurfaceVariant : playerColors.primary} />} onPress={() => { const next = repeatMode === 'off' ? 'track' : repeatMode === 'track' ? 'queue' : 'off'; saveRepeatMode(next); setRepeatMode(next); }} />
              </> : null}
              <Divider />
              <List.Item title="添加到 bilibili 收藏夹" left={props => <List.Icon {...props} icon="playlist-plus" />} onPress={() => performMenuAction(openPlayerRemoteFolders)} />
              <List.Item title="添加到本地歌单" left={props => <List.Icon {...props} icon="playlist-plus" />} onPress={() => performMenuAction(() => setPlaylistTrack({ ...video, cid: queue[queueIndex]?.bvid === video.bvid ? (queue[queueIndex].queueCid ?? queue[queueIndex].cid) : video.cid }))} />
              <List.Item title="编辑信息" left={props => <List.Icon {...props} icon="pencil" />} onPress={() => performMenuAction(() => setMetadataVisible(true))} />
              <List.Item title="查看作者" disabled={authorLoading} left={props => <List.Icon {...props} icon="account-music" />} onPress={() => performMenuAction(() => { void openVideoAuthor(); })} />
              <List.Item title="查看视频详情" left={props => <List.Icon {...props} icon="open-in-new" />} onPress={() => performMenuAction(() => navigation.navigate('MultiPage', { video }))} />
              {mode === 'music' ? <>
                <List.Item title="搜索歌词" left={props => <List.Icon {...props} icon="magnify" />} onPress={() => performMenuAction(openLyricSearch)} />
                <List.Item title="分享歌词" left={props => <List.Icon {...props} icon="share-variant" />} onPress={() => performMenuAction(() => setLyricsShareDialog(true))} />
              </> : null}
              <List.Item title="分享歌曲" left={props => <List.Icon {...props} icon="share-variant-outline" />} onPress={() => performMenuAction(() => setSongShareDialog(true))} />
            </>)}
          </PlayerFunctionalSheet>
        </Portal>
        <Portal>
          <Dialog visible={remoteDialog} dismissable={!remoteSaving} onDismiss={() => setRemoteDialog(false)}>
            <Dialog.Title>添加到收藏夹</Dialog.Title>
            {remoteError ? (
              <>
                <Dialog.Content><PaperText style={{ textAlign: 'center' }}>{remoteError === '请先登录 B 站账号' ? '登录 bilibili 账号后才能查看收藏夹' : `加载收藏夹失败：${remoteError}`}</PaperText></Dialog.Content>
                <Dialog.Actions>
                  <PaperButton onPress={() => setRemoteDialog(false)}>关闭</PaperButton>
                  {remoteError === '请先登录 B 站账号' ? <PaperButton onPress={() => { setRemoteDialog(false); navigation.navigate('Account', { openQr: true }); }}>登录</PaperButton> : <PaperButton onPress={openPlayerRemoteFolders}>重试</PaperButton>}
                </Dialog.Actions>
              </>
            ) : !remoteFolders ? (
              <Dialog.Content><ActivityIndicator size="large" /></Dialog.Content>
            ) : (
              <>
                <Dialog.ScrollArea style={{ height: 300 }}>
                  <ScrollView>
                    {remoteFolders.length === 0 ? <PaperText style={{ textAlign: 'center', padding: 16 }}>暂无收藏夹</PaperText> : remoteFolders.map(folder => (
                      <Checkbox.Item key={folder.id} label={folder.title} status={remoteSelection.includes(folder.id) ? 'checked' : 'unchecked'} onPress={() => setRemoteSelection(previous => previous.includes(folder.id) ? previous.filter(id => id !== folder.id) : [...previous, folder.id])} />
                    ))}
                  </ScrollView>
                </Dialog.ScrollArea>
                <Dialog.Actions>
                  <PaperButton disabled={remoteSaving} onPress={() => setRemoteDialog(false)}>取消</PaperButton>
                  <PaperButton disabled={remoteSaving} loading={remoteSaving} onPress={() => {
                    if (remoteBusy.current) return;
                    const added = remoteSelection.filter(id => !remoteFolders.some(folder => folder.id === id && folder.fav_state === 1));
                    const removed = remoteFolders.filter(folder => folder.fav_state === 1 && !remoteSelection.includes(folder.id)).map(folder => folder.id);
                    if (!added.length && !removed.length) { setRemoteDialog(false); return; }
                    remoteBusy.current = true;
                    setRemoteSaving(true);
                    const generation = remoteGeneration.current;
                    updateVideoFavoriteFolders(video.bvid, added, removed).then(() => {
                      if (generation === remoteGeneration.current) setRemoteDialog(false);
                    }).catch((cause: Error) => {
                      if (generation === remoteGeneration.current) setRemoteError(cause.message);
                    }).finally(() => { remoteBusy.current = false; setRemoteSaving(false); });
                  }}>确定</PaperButton>
                </Dialog.Actions>
              </>
            )}
          </Dialog>
        </Portal>
        <Portal>
          <Dialog visible={lyricSearchVisible} dismissable={!lyricFetching} onDismiss={closeLyricSearch}>
            <Dialog.Title>手动搜索歌词 {lyricLoading ? <ActivityIndicator size="small" /> : null}</Dialog.Title>
            <Dialog.Content>
              <Searchbar accessibilityLabel="输入歌曲名" placeholder="输入歌曲名" value={lyricQuery} onChangeText={setLyricQuery} onSubmitEditing={searchPlayerLyrics} />
            </Dialog.Content>
            <Dialog.ScrollArea style={{ height: 300 }}>
              <ScrollView keyboardShouldPersistTaps="handled">
                {lyricsError ? <PaperText accessibilityRole="alert" style={{ textAlign: 'center', padding: 16 }}>{lyricsError}</PaperText> : null}
                {!lyricResults && !lyricsError ? <PaperText style={{ textAlign: 'center', padding: 16 }}>请修改搜索关键词并回车搜索</PaperText> : null}
                {lyricLoading && lyricResults?.length === 0 ? <ActivityIndicator size="large" /> : null}
                {!lyricLoading && lyricResults?.length === 0 && !lyricsError ? <PaperText style={{ textAlign: 'center', padding: 16 }}>没有找到匹配的歌词</PaperText> : null}
                {lyricResults?.map(item => (
                  <Pressable key={`${item.source}:${item.remoteId}`} accessibilityRole="button" disabled={lyricFetching} onPress={() => selectPlayerLyric(item, true)} style={{ paddingVertical: 8 }}>
                    <PaperText variant="bodyMedium">{item.title}</PaperText>
                    <PaperText variant="bodySmall">{`${item.artist} - ${formatDurationToHHMMSS(Math.round(item.duration))} - ${{ netease: '网易云', kugou: '酷狗', qqmusic: 'QQ 音乐' }[item.source]}`}</PaperText>
                  </Pressable>
                ))}
              </ScrollView>
            </Dialog.ScrollArea>
            <Dialog.Actions><PaperButton disabled={lyricFetching} onPress={closeLyricSearch}>取消</PaperButton></Dialog.Actions>
          </Dialog>
        </Portal>
        <Portal>
          <LyricsOffsetControl visible={lyricOffsetVisible} offset={lyrics.offset} onChangeOffset={delta => setLyrics(previous => ({ ...previous, offset: previous.offset + delta }))} onClose={() => { if (lyricKey) saveLyrics(lyricKey, lyrics); setLyricOffsetVisible(false); }} />
          {lyricsEditor && lyricsEditor.key === lyricKey ? <EditLyricsDialog key={lyricsEditor.key} initialValue={lyricsEditor.initialValue} onSave={saveLyricsEditor} onClear={clearLyricsEditor} onClose={closeLyricsEditor} /> : null}
          <Snackbar visible={!!authorError} onDismiss={() => setAuthorError('')}>{authorError}</Snackbar>
          <Snackbar visible={!!lyricEditMessage} onDismiss={() => setLyricEditMessage('')}>{lyricEditMessage}</Snackbar>
          <PaperModal visible={(showPlayerLyrics || isTwoPane) && showLyricTools} onDismiss={() => { setShowLyricTools(false); setLyricsEditor(null); }} contentContainerStyle={[styles.playerActionsSheet, { backgroundColor: playerColors.elevation.level1 }]}>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 600 }}>
            <View style={styles.playerActionsHandle} />
            <PaperButton onPress={() => { setShowLyricTools(false); setLyricsEditor(null); }}>关闭</PaperButton>
            <Text style={styles.subheading}>歌词</Text>
            <Text style={styles.body}>自动匹配歌词源（切换歌曲后生效）</Text>
            {(
              [
                { id: 'auto', label: '自动' },
                { id: 'netease', label: '网易云音乐' },
                { id: 'qqmusic', label: 'QQ 音乐' },
                { id: 'kugou', label: '酷狗音乐' },
              ] as const
            ).map(option => (
              <Button
                key={option.id}
                label={`${option.label}${lyricSource === option.id ? ' ✓' : ''}`}
                onPress={() => {
                  saveLyricSource(option.id);
                  setLyricSource(option.id);
                }}
              />
            ))}
            <View>
              <Text style={styles.body}>
                歌词偏移 {lyrics.offset.toFixed(1)} 秒
              </Text>
              {([-0.5, 0.5] as const).map(delta => (
                <Button
                  key={delta}
                  label={delta > 0 ? '歌词延后 0.5 秒' : '歌词提前 0.5 秒'}
                  onPress={() => {
                    const next = { ...lyrics, offset: lyrics.offset + delta };
                    if (lyricKey) saveLyrics(lyricKey, next);
                    setLyrics(next);
                  }}
                />
              ))}
            </View>
            <TextInput
              accessibilityLabel="搜索歌词"
              style={styles.input}
              value={lyricQuery}
              onChangeText={setLyricQuery}
              placeholder="输入歌曲名搜索歌词"
            />
            <Button
              label="搜索歌词"
              onPress={searchPlayerLyrics}
            />
            {lyricLoading ? <ActivityIndicator /> : null}
            {lyricsError ? (
              <Text accessibilityRole="alert">{lyricsError}</Text>
            ) : null}
            {!lyricLoading && lyricResults?.length === 0 && !lyricsError ? (
              <Text style={styles.body}>没有找到匹配的歌词</Text>
            ) : null}
            {lyricResults?.map(item => (
              <Button
                key={`${item.source}:${item.remoteId}`}
                label={`${item.title} · ${item.artist} · ${Math.floor(item.duration / 60)}:${String(item.duration % 60).padStart(2, '0')} · ${{ netease: '网易云', kugou: '酷狗', qqmusic: 'QQ 音乐' }[item.source]}`}
                onPress={() => selectPlayerLyric(item)}
              />
            ))}
            <Button label="编辑歌词" onPress={() => { setShowLyricTools(false); openLyricsEditor(); }} />
            </ScrollView>
          </PaperModal>
        </Portal>
      </View>
    </View>
  );
}

/** HTYF 联邦入口。JS 栈使用普通页面，返回行为交由 React Navigation。 */
function Onboarding({ navigation }: StackScreenProps<Routes, 'Onboarding'>) {
  const finish = useCallback((target: OnboardingDestination) => {
    storage.set('onboarding.complete', true);
    if (navigation.canGoBack()) {
      if (target === 'guest') navigation.goBack();
      else if (target === 'qr') navigation.replace('Account', { openQr: true });
      else navigation.replace('PhoneLogin');
      return;
    }
    if (target === 'guest') navigation.reset({ index: 0, routes: [{ name: 'Search' }] });
    else if (target === 'qr') navigation.reset({ index: 1, routes: [{ name: 'Search' }, { name: 'Account', params: { openQr: true } }] });
    else navigation.reset({ index: 2, routes: [{ name: 'Search' }, { name: 'Account' }, { name: 'PhoneLogin' }] });
  }, [navigation]);

  return <OnboardingFlow onFinish={finish} />;
}

let sharedSyncPaused = false;

/** 应用前台自动拉取当前账号的共享歌单，离线失败不覆盖本地副本。 */
function SharedPlaylistRefresher() {
  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    let rerun = false;
    const refresh = async () => {
      if (sharedSyncPaused || controller.signal.aborted || AppState.currentState !== 'active')
        return;
      if (running) {
        rerun = true;
        return;
      }
      const session = readBBPlayerSession();
      if (!session) return;
      running = true;
      try {
        const pending = readPendingSharedTitles().filter(item => item.accountId === session.account.id);
        for (const item of pending) {
          if (controller.signal.aborted || readBBPlayerSession()?.token !== session.token) return;
          if (!readPendingSharedTitles().some(current => current.id === item.id && current.accountId === item.accountId && current.shareId === item.shareId)) continue;
          const playlist = readPlaylists().find(entry => entry.shareId === item.shareId && entry.shareAccountId === item.accountId && entry.shareRole === 'owner');
          if (!playlist) continue;
          try {
            await renameSharedPlaylist(item.shareId, item.title, session.token, controller.signal, item.description, item.coverUrl);
            if (controller.signal.aborted || readBBPlayerSession()?.token !== session.token) return;
            // 先持久化当前最新标题，再确认对应队列版本，避免中断后丢失编辑。
            updatePlaylists(items => items);
            acknowledgeSharedTitle(item);
            logRuntime('debug', 'shared.sync.completed');
          } catch {
            if (!controller.signal.aborted && readBBPlayerSession()?.token === session.token && readPendingSharedTitles().some(current => current.id === item.id && current.accountId === item.accountId && current.shareId === item.shareId)) {
              recordSharedSyncFailure({ id: item.id, accountId: item.accountId, shareId: item.shareId, kind: 'title', operationAt: Number(item.id.split('-')[0]) || Date.now() });
            }
            logRuntime('warning', 'shared.sync.failed');
            // 保留队列，联网恢复或下次启动时继续重试。
          }
        }
        const trackChanges = [
          ...readPendingSharedAdditions().filter(item => item.accountId === session.account.id).map(item => ({ kind: 'add' as const, item })),
          ...readPendingSharedRemovals().filter(item => item.accountId === session.account.id).map(item => ({ kind: 'remove' as const, item })),
          ...readPendingSharedReorders().filter(item => item.accountId === session.account.id).map(item => ({ kind: 'reorder' as const, item })),
        ].sort((a, b) => a.item.operationAt - b.item.operationAt);
        const failedTrackShares = new Set<string>();
        const isCurrent = (change: PendingTrackChange) => {
          if (controller.signal.aborted || readBBPlayerSession()?.token !== session.token) return false;
          const items = change.kind === 'add' ? readPendingSharedAdditions() : change.kind === 'remove' ? readPendingSharedRemovals() : readPendingSharedReorders();
          return items.some(entry => entry.id === change.item.id && entry.accountId === change.item.accountId && entry.shareId === change.item.shareId);
        };
        for (const change of trackChanges) {
          const { item } = change;
          if (controller.signal.aborted || readBBPlayerSession()?.token !== session.token) return;
          if (!isCurrent(change)) continue;
          if (failedTrackShares.has(item.shareId)) continue;
          const playlist = readPlaylists().find(entry => entry.shareId === item.shareId && entry.shareAccountId === item.accountId && (entry.shareRole === 'owner' || entry.shareRole === 'editor'));
          if (!playlist) continue;
          try {
            const result = await syncTrackChange(change, {
              isCurrent,
              getChanges: shareId => getSharedChanges(shareId, session.token, controller.signal),
              videos: sharedVideos,
              add: (entry, tracks, top) => addSharedTracks(entry.shareId, tracks, top, session.token, controller.signal, entry.operationAt),
              remove: entry => removeSharedTracks(entry.shareId, entry.tracks, session.token, controller.signal, entry.operationAt),
              planReorder: (tracks, entry) => planSharedReorderRelative(tracks, entry.sourceKey, entry.targetKey, entry.placement),
              reorder: (entry, plan) => reorderSharedTrack(entry.shareId, plan.track_unique_key, plan.sort_key, session.token, controller.signal, entry.operationAt),
            });
            if (result === 'canceled') continue;
            // 服务端按时间裁决，强制完整对账以发现被较新远端操作覆盖的结果。
            updatePlaylists(items => items.map(entry => entry.shareId === item.shareId && entry.shareAccountId === item.accountId ? { ...entry, shareUpdatedAt: 0 } : entry));
            if (change.kind === 'add') acknowledgeSharedAddition(change.item);
            else if (change.kind === 'remove') acknowledgeSharedRemoval(change.item);
            else acknowledgeSharedReorder(change.item);
            logRuntime('debug', 'shared.sync.completed');
          } catch {
            if (isCurrent(change)) recordSharedSyncFailure({ id: item.id, accountId: item.accountId, shareId: item.shareId, kind: change.kind, operationAt: item.operationAt });
            logRuntime('warning', 'shared.sync.failed');
            // 同一歌单按顺序重试；其他歌单不受影响。
            failedTrackShares.add(item.shareId);
          }
        }
        const candidates = readPlaylists().filter(
          item => !!item.shareId && item.shareAccountId === session.account.id,
        );
        for (const before of candidates) {
          if (
            controller.signal.aborted ||
            readBBPlayerSession()?.token !== session.token
          )
            return;
          try {
            const since = sharedPullCursor(before);
            const changes = await getSharedChanges(
              before.shareId!,
              session.token,
              controller.signal,
              since,
            );
            if (
              controller.signal.aborted ||
              readBBPlayerSession()?.token !== session.token
            )
              return;
            const after = applySharedChanges(before, changes, since);
            updatePlaylists(items => commitSharedPull(items, before, after));
          } catch {
            /* 离线或无权限时保留本地数据，稍后重试。 */
          }
        }
      } finally {
        running = false;
        if (rerun) {
          rerun = false;
          void refresh();
        }
      }
    };
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 60000);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh();
    });
    const sessionListener = storage.addOnValueChangedListener(key => {
      if (key === 'bbplayer.session' || key === 'shared.pendingTitles' || key === 'shared.pendingRemovals' || key === 'shared.pendingAdditions' || key === 'shared.pendingReorders' || key === sharedRetryKey) void refresh();
    });
    return () => {
      controller.abort();
      clearInterval(timer);
      appState.remove();
      sessionListener.remove();
    };
  }, []);
  return null;
}

/** 小程序启动时短暂显示已选海报，不延迟导航初始化。 */
function ThemeBootPoster() {
  const [initial] = useState(() => ({ id: readActiveSuit(), index: readActiveBootCardIndex(), pureWhite: readPureWhiteBackground() }));
  const [uri, setUri] = useState<string>();
  useEffect(() => {
    if (!initial.id || initial.pureWhite) return;
    let active = true;
    const timer = setTimeout(() => { active = false; setUri(undefined); }, 1200);
    void listSuitBootCards(initial.id).then(cards => { if (active) setUri(cards[initial.index]?.uri ?? cards[0]?.uri); });

    return () => { active = false; clearTimeout(timer); };
  }, [initial]);

  return uri ? <Image accessibilityLabel="主题启动海报" pointerEvents="none" source={{ uri }} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 999 }} /> : null;
}

/** 与源码根级播放条一致：进入隐藏页立即隐藏，返回后等当前页面转场完成再显示。 */
function AppNavigation({ firstOpen }: { firstOpen: boolean }) {
  const [navigation] = useState(() => createNavigationContainerRef<Routes>());
  const [routeName, setRouteName] = useState(firstOpen ? 'Onboarding' : 'Search');
  const [hidden, setHidden] = useState(firstOpen);
  const playback = usePlayback();
  const updateRoute = useCallback(() => {
    const route = navigation.getCurrentRoute();
    if (!route) return;
    setRouteName(route.name);
    if (shouldHideGlobalBar(route.name)) setHidden(true);
  }, [navigation]);
  const settleRoute = useCallback((name: string) => setHidden(shouldHideGlobalBar(name)), []);
  const visible = !hidden && !shouldHideGlobalBar(routeName);
  return <NowPlayingBarProvider visible={visible} hasTrack={!!playback.video}>
            <NavigationIndependentTree>
              <NavigationContainer ref={navigation} onReady={updateRoute} onStateChange={updateRoute}>
                <View style={styles.root}>
                <Stack.Navigator
                  initialRouteName={firstOpen ? 'Onboarding' : 'Search'}
                  screenOptions={{ headerShown: false }}
                  screenLayout={({ children, route }) => <BarReturnObserver routeName={route.name} onSettled={settleRoute}>{children}</BarReturnObserver>}
                  screenListeners={({ route, navigation: stackNavigation }) => ({
                    focus: () => { if (shouldHideGlobalBar(route.name)) setHidden(true); },
                    transitionEnd: ({ data }) => {
                      const state = stackNavigation.getState();
                      const settled = settledBarRoute(state, route.key, data.closing);
                      if (settled) setHidden(shouldHideGlobalBar(settled));
                    },
                  })}
                >
                  <Stack.Screen name="Onboarding" component={Onboarding} />
                  <Stack.Screen name="Search" component={HomeTabs} />
                  <Stack.Screen name="Player" component={Player} />
                  <Stack.Screen name="Uploader" component={Uploader} />
                  <Stack.Screen name="Comments" component={Comments} />
                  <Stack.Screen
                    name="CommentImages"
                    component={CommentImages}
                  />
                  <Stack.Screen name="Account" component={Account} />
                  <Stack.Screen name="PhoneLogin" component={PhoneLogin} />
                  <Stack.Screen name="Favorites" component={Favorites} />
                  <Stack.Screen name="ToView" component={ToView} />
                  <Stack.Screen name="Following" component={Following} />
                  <Stack.Screen name="Favorite" component={Favorite} />
                  <Stack.Screen
                    name="FavoriteSearch"
                    component={FavoriteSearch}
                  />
                  <Stack.Screen name="Collection" component={Collection} />
                  <Stack.Screen name="MultiPage" component={MultiPage} />
                  <Stack.Screen
                    name="ExternalImport"
                    component={ExternalImport}
                  />
                  <Stack.Screen name="History" component={History} />
                  <Stack.Screen name="Recent" component={Recent} />
                  <Stack.Screen name="Library" component={Library} />
                  <Stack.Screen name="Downloads" component={Downloads} />
                  <Stack.Screen
                    name="StorageSettings"
                    component={StorageSettings}
                  />
                  <Stack.Screen name="PrivateData" component={PrivateData} />
                  <Stack.Screen name="Backup" component={BackupPage} />
                  <Stack.Screen name="Settings" component={Settings} />
                  <Stack.Screen name="CdnSettings" component={CdnSettings} />
                  <Stack.Screen
                    name="GeneralSettings"
                    component={GeneralSettings}
                  />
                  <Stack.Screen
                    name="AppearanceSettings"
                    component={AppearanceSettings}
                  />
                  <Stack.Screen name="ThemeSearch" component={ThemeSearch} />
                  <Stack.Screen
                    name="PlaybackSettings"
                    component={PlaybackSettings}
                  />
                  <Stack.Screen
                    name="LyricsSettings"
                    component={LyricsSettings}
                  />
                  <Stack.Screen
                    name="AboutSettings"
                    component={AboutSettings}
                  />
                  <Stack.Screen name="OpenSourceLicenses" component={OpenSourceLicenses} />
                  <Stack.Screen name="DonationSettings" component={DonationSettings} />
                  <Stack.Screen name="BBAccount" component={BBAccount} />
                  <Stack.Screen
                    name="SharedPlaylists"
                    component={SharedPlaylists}
                  />
                  <Stack.Screen name="Sharing" component={Sharing} />
                  <Stack.Screen
                    name="SharedPreview"
                    component={SharedPreview}
                  />
                  <Stack.Screen name="Playlist" component={Playlist} />
                </Stack.Navigator>
                  <GlobalNowPlayingUI navigation={navigation} visible={visible} isHome={routeName === 'Search'} />
                </View>
              </NavigationContainer>
            </NavigationIndependentTree>
  </NowPlayingBarProvider>;
}

export function App() {
  const [firstOpen] = useState(
    () =>
      storage.getBoolean('onboarding.complete') !== true &&
      storage.getAllKeys().every(key => key === 'downloads.tasks' || key.startsWith('diagnostics.')),
  );
  useEffect(() => {
    initializeLogs();
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') logRuntime('debug', 'app.foreground');
    });
    return () => listener.remove();
  }, []);
  const pureWhite = usePureWhiteBackground();
  const paperTheme = useMemo(
    () =>
      pureWhite
        ? {
            ...MD3LightTheme,
            colors: {
              ...MD3LightTheme.colors,
              background: '#ffffff',
              surface: '#ffffff',
            },
          }
        : undefined,
    [pureWhite],
  );
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <PaperProvider theme={paperTheme}>
          <PlaybackProvider>
            <SharedPlaylistRefresher />
            <AppNavigation firstOpen={firstOpen} />
          </PlaybackProvider>
        </PaperProvider>
        <ThemeBootPoster />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;

const styles = StyleSheet.create({
  root: { flex: 1 },
  page: { flex: 1, backgroundColor: '#fffbff' },
  heatmapHint: {
    color: '#756b78',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  sharedOwner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  sharedOwnerAvatar: { width: 24, height: 24, borderRadius: 12 },
  sharedHint: {
    color: '#4f3760',
    backgroundColor: '#f0e7f5',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  historySummary: {
    alignItems: 'center',
    padding: 20,
    marginVertical: 16,
    borderRadius: 16,
    backgroundColor: '#eee7f0',
    gap: 8,
  },
  historyDuration: { color: '#684683', fontWeight: '700', fontSize: 26 },
  historyCount: { alignItems: 'flex-end', minWidth: 52 },
  backupActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginVertical: 12,
  },
  downloadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  downloadTask: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd4df',
    paddingVertical: 8,
  },
  downloadTaskRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  downloadProgress: { height: 3, borderRadius: 3 },
  playlistSelectionActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  playlistCheckbox: { fontSize: 22, color: '#684683' },
  dialogOption: { paddingVertical: 10 },
  dialogList: { maxHeight: 320 },
  playlistToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playlistToolbarTitle: {
    flex: 1,
    color: '#302837',
    fontWeight: '600',
    fontSize: 16,
    marginHorizontal: 8,
  },
  playlistHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 20,
  },
  playlistCover: { width: 120, height: 120, borderRadius: 16 },
  playlistCoverFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eaddf2',
  },
  playlistCoverText: { color: '#684683', fontSize: 42, fontWeight: '600' },
  playlistTitle: {
    color: '#231827',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  playlistActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  playlistTrackPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  localPlaylistIndex: { width: 35, alignItems: 'center', justifyContent: 'center' },
  localPlaylistDetails: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  localPlaylistArtwork: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eaddf2',
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  playerHeaderLabel: { flex: 1, minWidth: 0, textAlign: 'center', color: '#302837', fontWeight: '600', fontSize: 16 },
  playerIconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerIcon: { color: '#302837', fontSize: 30 },
  playerLyricArea: {
    width: '100%',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  playerTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  playerTrackTitle: { color: '#231827', fontSize: 22, fontWeight: '700' },
  playerArtist: { color: '#756b78', fontSize: 14, marginTop: 2 },
  playerFavorite: { color: '#684683', fontSize: 30 },
  resumeCard: { marginTop: 12 },
  playerChapterTitle: { color: '#756b78', textAlign: 'center', height: 24 },
  chapterMarkerTrack: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 3,
    height: 7,
  },
  chapterMarker: {
    position: 'absolute',
    width: 2,
    height: 7,
    marginLeft: -1,
    borderRadius: 1,
    backgroundColor: '#9983a7',
  },
  playerTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  playerTime: { color: '#756b78', fontSize: 12 },
  playerErrorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playerQuickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    columnGap: 12,
    rowGap: 12,
    paddingVertical: 18,
  },
  playerSecondaryControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 12,
  },
  playerActionsSheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 600,
    maxHeight: '80%',
    paddingHorizontal: 0,
    paddingBottom: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    position: 'absolute',
    bottom: 0,
  },
  playerWideComments: { position: 'absolute', top: 0, bottom: 0, right: 0, left: 16, borderTopLeftRadius: 16, borderBottomLeftRadius: 16, overflow: 'hidden', elevation: 6 },
  playerCommentsHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  playerWideColumns: { flex: 1, minHeight: 0, flexDirection: 'row', alignItems: 'stretch', paddingBottom: 8 },
  playerWidePlayback: { width: '42%', minHeight: 0, maxWidth: MAX_WIDTH.player, alignSelf: 'center', height: '100%' },
  playerWideReader: { flex: 1, minWidth: 0, borderLeftWidth: StyleSheet.hairlineWidth, paddingHorizontal: 24 },
  playerSingleColumn: { flex: 1, minHeight: 0, width: '100%', maxWidth: MAX_WIDTH.player, alignSelf: 'center' },
  playerLyricMenu: { position: 'absolute', right: 0, bottom: 0 },
  playerMenuHighFreqRow: { width: '100%', flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 12 },
  playerActionsHandle: { width: 32, height: 4, borderRadius: 2, alignSelf: 'center', marginVertical: 12, backgroundColor: '#8a808e' },
  playerActionsTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  playerActionText: { color: '#684683', fontSize: 14, fontWeight: '600' },
  followingGroups: { flexDirection: 'row', gap: 8, paddingBottom: 12 },
  followingChip: {
    borderWidth: 1,
    borderColor: '#c8bbc9',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  followingChipSelected: { backgroundColor: '#eaddf2', borderColor: '#eaddf2' },
  followingRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  followingAvatar: { width: 48, height: 48, borderRadius: 24 },
  commentRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd4df',
  },
  commentAvatar: { width: 40, height: 40, borderRadius: 20 },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  commentName: { color: '#684683', fontSize: 13, fontWeight: '600' },
  commentMeta: { color: '#756b78', fontSize: 12 },
  commentLiked: { color: '#684683', fontSize: 12, fontWeight: '600' },
  commentMessage: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 8,
  },
  commentText: { color: '#231827', fontSize: 14, lineHeight: 21 },
  commentPictures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  commentPicture: { width: 90, height: 90, borderRadius: 8 },
  commentActions: { flexDirection: 'row', gap: 24, paddingVertical: 12 },
  commentReplies: {
    backgroundColor: '#eee7f0',
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  searchResultRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  searchResultIndex: {
    width: 24,
    textAlign: 'center',
    color: '#756b78',
    fontSize: 13,
  },
  searchUsers: { gap: 12, paddingVertical: 4 },
  searchUserCard: {
    width: 112,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#eee7f0',
    alignItems: 'center',
    gap: 4,
  },
  searchUserSingle: {
    minWidth: '100%',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#eee7f0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  searchUserSingleText: { flex: 1 },
  searchUserAvatar: { width: 56, height: 56, borderRadius: 28 },
  searchUserName: { color: '#4f3760', fontWeight: '600', fontSize: 14 },
  searchBar: {
    borderRadius: 9999,
    backgroundColor: '#eee7f0',
    marginBottom: 16,
  },
  tabBar: { flexDirection: 'row', backgroundColor: '#f4eef6', paddingTop: 8 },
  rail: { backgroundColor: '#f4eef6', alignItems: 'center', gap: 8 },
  tabButton: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabIcon: {
    width: 64,
    height: 32,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconSelected: { backgroundColor: '#eaddf2' },
  tabLabel: { fontSize: 12, color: '#665c68' },
  tabLabelSelected: { color: '#4f3760', fontWeight: '600' },
  libraryTabs: { flexDirection: 'row', flexGrow: 1, marginTop: 8, marginBottom: 8 },
  libraryTab: {
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderBottomWidth: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#231827',
    marginTop: 12,
    marginBottom: 8,
  },
  listRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  listArtwork: {
    width: 56,
    height: 56,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eaddf2',
  },
  artworkSymbol: { color: '#684683', fontSize: 26 },
  listText: { flex: 1 },
  chevron: { color: '#756b78', fontSize: 28 },
  emptyText: { color: '#756b78', textAlign: 'center', marginTop: 32 },
  remoteLibraryEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  libraryLoginState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  libraryHeaderActions: { flexDirection: 'row', alignItems: 'center' },
  libraryGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  playlistLibraryItem: { paddingVertical: 8, overflow: 'hidden' },
  playlistLibraryItemContent: { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 12 },
  playlistLibraryGridContent: { flexDirection: 'column', alignItems: 'flex-start', gap: 12 },
  libraryGridCard: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#f4eef6',
  },
  libraryGridArtwork: { width: '100%', height: undefined, aspectRatio: 1 },
  profileRow: {
    minHeight: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
  },
  profileAvatar: { width: 64, height: 64, borderRadius: 32 },
  profileName: { fontSize: 21, fontWeight: '700', color: '#231827' },
  accountBar: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eee7f0',
  },
  accountStatus: { flex: 1, textAlign: 'right', color: '#665c68' },
  metrics: { flexDirection: 'row', gap: 56, paddingVertical: 12 },
  metricValue: { fontSize: 24, fontWeight: '700', color: '#231827' },
  profileColumns: { flexDirection: 'row', gap: 32 },
  profilePrimaryColumn: { width: 300 },
  profileMenuRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  menuIcon: { width: 24, color: '#665c68', fontSize: 23, textAlign: 'center' },
  accountForm: { gap: 10, marginTop: 16 },
  accountSegments: {
    flexDirection: 'row',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#b8aabc',
    marginVertical: 8,
  },
  accountSegment: { flex: 1, padding: 12, alignItems: 'center' },
  accountSegmentActive: { backgroundColor: '#eaddf2' },
  accountProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    borderRadius: 18,
    backgroundColor: '#eee7f0',
  },
  accountHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 28,
  },
  accountAvatar: { width: 72, height: 72, borderRadius: 36 },
  accountQrArea: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    paddingVertical: 40,
  },
  accountActions: { marginVertical: 24 },
  settingsSection: {
    color: '#684683',
    fontWeight: '600',
    marginTop: 24,
    marginBottom: 8,
    marginHorizontal: 12,
  },
  playbackSettingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -12,
    marginBottom: 12,
  },
  privateDataHeader: { gap: 2, paddingHorizontal: 8, paddingVertical: 12 },
  licenseItem: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ddd4df' },
  playbackSettingsTitle: { fontSize: 22, fontWeight: '400', marginBottom: 0 },
  playbackSettingsContent: { marginHorizontal: 9 },
  playbackSettingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 12,
  },
  playbackSettingsQuality: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginHorizontal: -12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 12,
  },
  settingsItem: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd4df',
  },
  settingsIcon: {
    width: 28,
    textAlign: 'center',
    color: '#665c68',
    fontSize: 22,
  },
  aboutHero: {
    padding: 20,
    borderRadius: 8,
    gap: 8,
    marginVertical: 12,
  },
  settingsRow: {
    minHeight: 72,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd4df',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#231827',
    marginBottom: 12,
  },
  subheading: {
    fontSize: 19,
    fontWeight: '600',
    color: '#231827',
    marginTop: 18,
    marginBottom: 8,
  },
  input: {
    minHeight: 48,
    backgroundColor: '#f1e8f4',
    borderRadius: 16,
    paddingHorizontal: 16,
    color: '#231827',
  },
  button: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
  },
  action: { color: '#684683', fontWeight: '600', fontSize: 16 },
  row: {
    minHeight: 56,
    justifyContent: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#dfd0e2',
  },
  label: { fontSize: 16, fontWeight: '500', color: '#231827' },
  body: { fontSize: 14, color: '#514555' },
  audio: { width: 1, height: 1 },
});
