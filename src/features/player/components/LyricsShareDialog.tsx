import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { Button, Dialog, Text } from 'react-native-paper';
import type { LyricLine } from '@bbplayer/splash';
import type { Part, VideoResult } from '../../../bilibili';
import { toggleLyricSelection } from '../utils/lyricSelection';
import { SongShareDialog } from './SongShareDialog';

export function LyricsShareDialog({ visible, lines, video, part, onDismiss }: {
  visible: boolean;
  lines: LyricLine[];
  video: VideoResult;
  part?: Part;
  onDismiss: () => void;
}) {
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [preview, setPreview] = useState(false);
  const [autoAction, setAutoAction] = useState<{ id: number; action: 'save' | 'share' } | null>(null);
  const actionSequence = useRef(0);
  const [error, setError] = useState('');
  useEffect(() => {
    if (visible) {
      setSelected(new Set());
      setPreview(false);
      setAutoAction(null);
      setError('');
    }
  }, [visible, video.bvid, part?.cid, lines]);
  const selectedLines = lines.filter((_, index) => selected.has(index));

  const openPreview = (action?: 'save' | 'share') => {
    setAutoAction(action ? { id: ++actionSequence.current, action } : null);
    setPreview(true);
  };

  return (
    <>
      <Dialog visible={visible && !preview} onDismiss={onDismiss}>
        <Dialog.Title>选择歌词分享（{selected.size}/5）</Dialog.Title>
        <Dialog.ScrollArea>
          <ScrollView style={styles.list}>
            {lines.length ? lines.map((line, index) => (
              <Pressable
                key={`${line.startTime}:${line.endTime}:${line.content}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected.has(index) }}
                style={styles.row}
                onPress={() => {
                  const next = toggleLyricSelection(selected, index);

                  if (!next) setError('最多选择 5 句歌词');
                  else { setSelected(next); setError(''); }
                }}
              >
                <Text>{selected.has(index) ? '☑' : '☐'} {line.content}</Text>
                {line.translations?.[0] || line.translation ? <Text style={styles.translation}>{line.translations?.[0] || line.translation}</Text> : null}
              </Pressable>
            )) : <Text>暂无歌词</Text>}
            {error ? <Text accessibilityRole="alert">{error}</Text> : null}
          </ScrollView>
        </Dialog.ScrollArea>
        <Dialog.Actions>
          <Button onPress={onDismiss}>关闭</Button>
          <Button disabled={!selected.size} onPress={() => openPreview()}>预览</Button>
          <Button disabled={!selected.size} onPress={() => openPreview('save')}>保存</Button>
          <Button mode="contained" disabled={!selected.size} onPress={() => openPreview('share')}>分享</Button>
        </Dialog.Actions>
      </Dialog>
      <SongShareDialog visible={visible && preview} video={video} part={part} lyrics={selectedLines} autoAction={autoAction} onDismiss={() => { setAutoAction(null); setPreview(false); }} />
    </>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 350 },
  row: { paddingVertical: 10 },
  translation: { opacity: 0.7, marginLeft: 24 },
});
