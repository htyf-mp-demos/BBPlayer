import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { chapterInitialOffset, type Chapter } from '../utils/chapters';

/** 仅在弹窗打开时定位一次，用户开始滚动后不再抢夺位置。 */
export function ChapterList({ chapters, currentIndex, visible, formatTime, onSelect }: {
  chapters: Chapter[];
  currentIndex: number;
  visible: boolean;
  formatTime: (seconds: number) => string;
  onSelect: (chapter: Chapter) => void;
}) {
  const list = useRef<ScrollViewInstance>(null);
  const layouts = useRef<Record<string, { y: number; height: number }>>({});
  const viewport = useRef(0);
  const contentReady = useRef(false);
  const didScroll = useRef(false);

  useLayoutEffect(() => {
    didScroll.current = false;
    contentReady.current = false;
    viewport.current = 0;
    layouts.current = {};
  }, [visible]);

  const locate = useCallback(() => {
    if (!visible || didScroll.current || !contentReady.current || !viewport.current) return;
    const chapter = chapters[currentIndex];
    const row = chapter && layouts.current[chapter.id];

    if (!row || !list.current) return;
    requestAnimationFrame(() => {
      if (didScroll.current || !list.current) return;
      didScroll.current = true;
      list.current.scrollTo({ y: chapterInitialOffset(row.y, row.height, viewport.current), animated: false });
    });
  }, [chapters, currentIndex, visible]);

  useEffect(() => { locate(); }, [locate]);

  return <ScrollView
    ref={list}
    nestedScrollEnabled
    style={{ maxHeight: 400 }}
    onLayout={event => { viewport.current = event.nativeEvent.layout.height; locate(); }}
    onContentSizeChange={() => { contentReady.current = true; locate(); }}
    onScrollBeginDrag={() => { didScroll.current = true; }}
  >
    {chapters.map((chapter, index) => <Pressable
      key={chapter.id}
      accessibilityRole="button"
      accessibilityState={{ selected: currentIndex === index }}
      onLayout={event => { layouts.current[chapter.id] = event.nativeEvent.layout; locate(); }}
      onPress={() => onSelect(chapter)}
      style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 12, backgroundColor: currentIndex === index ? '#e8d8f1' : 'transparent' }}
    >
      <Text style={{ color: '#756b78', marginRight: 12 }}>{formatTime(chapter.startSeconds)}</Text>
      <View style={{ flex: 1 }}><Text style={{ color: '#302837' }}>{chapter.title}</Text>{currentIndex === index ? <Text style={{ color: '#684683' }}>正在播放</Text> : null}</View>
    </Pressable>)}
  </ScrollView>;
}
