import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import type { LyricLine } from '@bbplayer/splash';
import MaskedView from '@react-native-masked-view/masked-view';
import { Icon, IconButton, Searchbar, Text as PaperText, TouchableRipple, useTheme } from 'react-native-paper';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { subtitleIndexAt, subtitleParagraphs, subtitleSearchIndex, subtitleSeparator, subtitleTimestamp } from '../utils/subtitles';

export function SubtitleToolbar({ label, canSelect, onSelect, canSearch = false, searching = false, query = '', resultIndex = 0, resultCount = 0, onOpen, onClose, onChange, onNavigate }: {
  label: string; canSelect: boolean; onSelect: () => void; canSearch?: boolean; searching?: boolean; query?: string; resultIndex?: number; resultCount?: number; onOpen?: () => void; onClose?: () => void; onChange?: (value: string) => void; onNavigate?: (direction: number) => void;
}) {
  const { colors } = useTheme();
  const input = useRef<ComponentRef<typeof Searchbar>>(null);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(searching ? 1 : 0, { duration: 280, easing: Easing.bezier(0.2, 0, 0, 1) });

    if (!searching) {
      input.current?.blur();

      return;
    }

    const timer = setTimeout(() => input.current?.focus(), 280);

    return () => clearTimeout(timer);
  }, [searching, progress]);
  const languageStyle = useAnimatedStyle(() => ({ flexGrow: 1 - progress.value }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const searchStyle = useAnimatedStyle(() => ({ flexGrow: progress.value }));
  const fieldStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return <View style={{ paddingHorizontal: 24, paddingBottom: 4, gap: 4 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Animated.View style={[{ flexBasis: 48, flexShrink: 0, minWidth: 48, height: 48, borderRadius: 24, overflow: 'hidden' }, languageStyle]}>
      <TouchableRipple onPress={onSelect} disabled={!canSelect} accessibilityRole="button" accessibilityLabel={`选择字幕：${label}`} style={{ flex: 1, borderRadius: 24, backgroundColor: colors.surfaceVariant }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 12 }}>
          <Icon source="subtitles-outline" size={24} color={canSelect ? colors.onSurfaceVariant : colors.onSurfaceDisabled} />
          <Animated.View style={[{ flex: 1 }, labelStyle]}><PaperText variant="labelLarge" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>{label}</PaperText></Animated.View>
        </View>
      </TouchableRipple>
      </Animated.View>
      <Animated.View style={[{ flexBasis: 48, flexShrink: 0, minWidth: 48, height: 48, borderRadius: 24, overflow: 'hidden' }, searchStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, fieldStyle]} pointerEvents={searching ? 'auto' : 'none'} accessibilityElementsHidden={!searching} importantForAccessibility={searching ? 'auto' : 'no-hide-descendants'}>
          <Searchbar ref={input} placeholder="搜索本期字幕" accessibilityLabel="搜索本期字幕" value={query} onChangeText={onChange ?? (() => {})} onSubmitEditing={() => onNavigate?.(1)} onIconPress={() => input.current?.focus()} right={() => <IconButton icon="close" accessibilityLabel="关闭字幕搜索" onPress={onClose} style={{ margin: 0, width: 44, height: 44 }} />} style={{ height: 48, borderRadius: 24, elevation: 0 }} inputStyle={{ minHeight: 48, paddingLeft: 0, fontSize: 14 }} />
        </Animated.View>
        {!searching ? <IconButton icon="magnify" accessibilityLabel="搜索字幕" disabled={!canSearch} onPress={onOpen} style={{ margin: 0, width: 48, height: 48 }} /> : null}
      </Animated.View>
    </View>
    {searching && !!query.trim() ? <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingLeft: 12 }}>
      <PaperText variant="bodySmall" accessibilityLiveRegion="polite" style={{ color: colors.onSurfaceVariant, flex: 1 }}>{resultCount ? `${resultIndex + 1} / ${resultCount} 段匹配` : '未找到匹配内容'}</PaperText>
      <IconButton icon="chevron-up" accessibilityLabel="上一条搜索结果" disabled={!resultCount || resultIndex === 0} onPress={() => onNavigate?.(-1)} style={{ margin: 0, width: 44, height: 44 }} />
      <IconButton icon="chevron-down" accessibilityLabel="下一条搜索结果" disabled={!resultCount || resultIndex >= resultCount - 1} onPress={() => onNavigate?.(1)} style={{ margin: 0, width: 44, height: 44 }} />
    </View> : null}
  </View>;
}

/** 复用原版分段规则；搜索时保留每句字幕的独立跳转位置。 */
export function SubtitleTranscript({
  lines,
  position,
  height,
  onSeek,
  label,
  canSelect,
  onSelect,
}: {
  lines: LyricLine[];
  position: number;
  height: number;
  onSeek: (seconds: number) => void;
  label: string;
  canSelect: boolean;
  onSelect: () => void;
}) {
  const { colors } = useTheme();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [resultIndex, setResultIndex] = useState(0);
  const [follow, setFollow] = useState(true);
  const [currentVisible, setCurrentVisible] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(height);
  const viewport = useRef({ offset: 0, height: 0 });
  const scroll = useRef<ScrollViewInstance>(null);
  const paragraphs = useMemo(() => subtitleParagraphs(lines), [lines]);
  const active = subtitleIndexAt(lines, position);

  const current = paragraphs.find(p =>
    p.cues.some(cue => cue.index === active),
  );

  const currentId = current?.id;
  const normalized = query.trim().toLocaleLowerCase();

  const layouts = useMemo<Record<string, { y: number; height: number } | undefined>>(() => Object.fromEntries(
    paragraphs.filter(paragraph => !normalized || paragraph.content.toLocaleLowerCase().includes(normalized)).map(paragraph => [paragraph.id, undefined]),
  ), [paragraphs, normalized]);

  const visible = normalized
    ? paragraphs.filter(p => p.content.toLocaleLowerCase().includes(normalized))
    : paragraphs;

  const focusedId = normalized ? visible[resultIndex]?.id : undefined;

  const scrollToId = useCallback((id: string | undefined) => {
    if (id && layouts[id] !== undefined)
      scroll.current?.scrollTo({ y: Math.max(0, layouts[id].y - 40), animated: true });
  }, [layouts]);

  const updateCurrentVisibility = useCallback(() => {
    const bounds = currentId ? layouts[currentId] : undefined;
    const { offset, height: visibleHeight } = viewport.current;
    setCurrentVisible(!!bounds && visibleHeight > 0 && bounds.y < offset + visibleHeight && bounds.y + bounds.height > offset);
  }, [currentId, layouts]);

  useEffect(() => { updateCurrentVisibility(); }, [updateCurrentVisibility]);

  const navigateSearch = (direction: number) => {
    const next = subtitleSearchIndex(resultIndex, direction, visible.length);
    setResultIndex(next);
    scrollToId(visible[next]?.id);
  };

  const seek = (seconds: number) => {
    Keyboard.dismiss();
    setQuery('');
    setSearching(false);
    setFollow(true);
    onSeek(seconds);
  };

  const locate = useCallback(() => {
    if (currentId && layouts[currentId] !== undefined)
      scroll.current?.scrollTo({
        y: Math.max(0, layouts[currentId].y - 40),
        animated: true,
      });
  }, [currentId, layouts]);

  useEffect(() => {
    if (follow && !normalized) locate();
  }, [locate, follow, normalized]);

  useEffect(() => {
    if (focusedId) scrollToId(focusedId);
  }, [focusedId, normalized, scrollToId]);

  useEffect(() => {
    setQuery('');
    setResultIndex(0);
    setSearching(false);
    setFollow(true);
  }, [lines]);

  return (
    <View style={{ flex: 1 }}>
      <SubtitleToolbar label={label} canSelect={canSelect} onSelect={onSelect} canSearch searching={searching} query={query} resultIndex={resultIndex} resultCount={visible.length} onOpen={() => { setSearching(true); setFollow(false); }} onClose={() => { Keyboard.dismiss(); setQuery(''); setSearching(false); setResultIndex(0); setFollow(true); }} onChange={value => { setResultIndex(0); setQuery(value); setFollow(false); }} onNavigate={direction => { Keyboard.dismiss(); navigateSearch(direction); }} />
      <MaskedView style={{ flex: 1 }} onLayout={event => setViewportHeight(event.nativeEvent.layout.height)} maskElement={<Svg width="100%" height="100%"><Defs><LinearGradient id="subtitle-fade-mask" x1="0" y1="0" x2="0" y2="1"><Stop offset="0%" stopColor="black" stopOpacity={0} /><Stop offset={`${Math.min(50, 6000 / Math.max(1, viewportHeight))}%`} stopColor="black" stopOpacity={1} /><Stop offset={`${100 - Math.min(50, 6000 / Math.max(1, viewportHeight))}%`} stopColor="black" stopOpacity={1} /><Stop offset="100%" stopColor="black" stopOpacity={0} /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#subtitle-fade-mask)" /></Svg>}>
      <ScrollView
        ref={scroll}
        key={normalized}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        style={{ height }}
        contentContainerStyle={{ paddingTop: 60, paddingBottom: 80 }}
        onLayout={event => {
          viewport.current = { offset: 0, height: event.nativeEvent.layout.height };
          updateCurrentVisibility();
        }}
        onScroll={event => {
          viewport.current = { offset: event.nativeEvent.contentOffset.y, height: event.nativeEvent.layoutMeasurement.height };
          updateCurrentVisibility();
        }}
        scrollEventThrottle={32}
        onContentSizeChange={() => {
          if (follow && !normalized) requestAnimationFrame(locate);
          else if (focusedId) requestAnimationFrame(() => scrollToId(focusedId));
        }}
        onScrollBeginDrag={() => setFollow(false)}
      >
        {visible.length ? (
          visible.map(paragraph => (
            <View
              key={paragraph.id}
              onLayout={event => {
                layouts[paragraph.id] = { y: event.nativeEvent.layout.y, height: event.nativeEvent.layout.height };

                if (current?.id === paragraph.id) updateCurrentVisibility();

                if (follow && !normalized && current?.id === paragraph.id) requestAnimationFrame(locate);

                if (normalized && focusedId === paragraph.id) requestAnimationFrame(() => scrollToId(paragraph.id));
              }}
              style={{ paddingLeft: 22, paddingRight: 24, paddingBottom: 16, borderLeftWidth: 2, borderLeftColor: focusedId === paragraph.id ? colors.primary : 'transparent' }}
            >
              <Pressable accessibilityRole="button" accessibilityLabel={`跳转到 ${subtitleTimestamp(paragraph.startTime)}`} onPress={() => seek(paragraph.startTime / 1000)}><PaperText variant="labelMedium" style={{ color: colors.onSurfaceVariant, paddingVertical: 8, fontVariant: ['tabular-nums'] }}>{subtitleTimestamp(paragraph.startTime)}</PaperText></Pressable>
              <Text style={{ fontSize: 18, lineHeight: 30, fontWeight: '400', color: colors.onSurface }}>
                {paragraph.cues.map(({ line, index }, cueIndex) => (
                  <Text
                    key={index}
                    accessibilityRole="button"
                    accessibilityLabel={`从此句播放：${line.content}`}
                    onPress={() => seek(line.startTime / 1000)}
                    style={{
                      color: index === active ? colors.onSecondaryContainer : normalized && line.content.toLocaleLowerCase().includes(normalized) ? colors.onTertiaryContainer : colors.onSurface,
                      backgroundColor: index === active ? colors.secondaryContainer : normalized && line.content.toLocaleLowerCase().includes(normalized) ? colors.tertiaryContainer : 'transparent',
                    }}
                  >
                    {cueIndex ? subtitleSeparator(paragraph.cues[cueIndex - 1].line.content, line.content) : ''}
                    {line.content}
                  </Text>
                ))}
              </Text>
            </View>
          ))
        ) : (
          <Text style={{ color: '#756b78', paddingVertical: 20 }}>
            没有找到相关字幕，试试其他关键词
          </Text>
        )}
      </ScrollView>
      </MaskedView>
      {!follow && !currentVisible ? <IconButton icon="crosshairs-gps" mode="contained" accessibilityLabel="定位到正在播放的字幕" onPress={() => { Keyboard.dismiss(); setQuery(''); setSearching(false); setFollow(true); }} style={{ position: 'absolute', right: 16, bottom: 16 }} /> : null}
    </View>
  );
}
