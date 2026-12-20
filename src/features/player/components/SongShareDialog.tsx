import React, { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Dialog, Text, useTheme } from 'react-native-paper';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { create as createQr } from 'qrcode/lib/core/qrcode';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import Share from 'react-native-share';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { mediaHeaders, type Part, type VideoResult } from '../../../bilibili';
import { songShareUrl } from '../utils/songShare';
import type { LyricLine } from '@bbplayer/splash';
import { getColors } from 'react-native-image-colors';
import { DEFAULT_SHARE_COLOR, shareCardColor } from '../utils/shareCardColor';

/** 用宿主已有的截图和分享模块实现原版歌曲分享卡片。 */
export function SongShareDialog({ visible, video, part, lyrics, autoAction, onDismiss }: {
  visible: boolean;
  video: VideoResult;
  part?: Part;
  lyrics?: LyricLine[];
  autoAction?: { id: number; action: 'save' | 'share' } | null;
  onDismiss: () => void;
}) {
  const card = useRef<ComponentRef<typeof View>>(null);
  const [imageReady, setImageReady] = useState(!video.pic);
  const [layoutReady, setLayoutReady] = useState(false);
  const [paletteReady, setPaletteReady] = useState(!video.pic);
  const [backgroundColor, setBackgroundColor] = useState(DEFAULT_SHARE_COLOR);
  const theme = useTheme();
  const handledAction = useRef<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const url = useMemo(() => songShareUrl(video, part), [video, part]);
  const qr = useMemo(() => createQr(url, { errorCorrectionLevel: 'M' }), [url]);

  useEffect(() => {
    if (visible) {
      setImageReady(!video.pic);
      setError('');
      setMessage('');
    } else setLayoutReady(false);
  }, [visible, video.pic]);

  useEffect(() => {
    let active = true;
    setBackgroundColor(DEFAULT_SHARE_COLOR);
    setPaletteReady(!visible || !video.pic);

    if (!visible || !video.pic) return;
    const uri = video.pic.startsWith('//') ? `https:${video.pic}` : video.pic;

    const timeout = setTimeout(() => {
      active = false;
      setPaletteReady(true);
    }, 8000);

    Promise.resolve()
      .then(() => getColors(uri, { fallback: DEFAULT_SHARE_COLOR, cache: true, headers: mediaHeaders }))
      .then(palette => { if (active) setBackgroundColor(shareCardColor(palette, theme.dark)); })
      .catch(() => {})
      .finally(() => { if (active) { clearTimeout(timeout); setPaletteReady(true); } });

    return () => { active = false; clearTimeout(timeout); };
  }, [visible, video.pic, theme.dark]);

  const perform = useCallback(async (action: 'save' | 'share') => {
    if (busy || !imageReady || !layoutReady || !paletteReady) return;
    setBusy(true);
    setError('');
    let uri: string | undefined;

    try {
      uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });

      if (action === 'save') {
        await CameraRoll.save(uri, { type: 'photo' });
        setMessage('已保存到相册');
      } else {
        await Share.open({ url: uri, type: 'image/png', failOnCancel: false });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '生成或分享图片失败');
    } finally {
      if (uri) {
        try { releaseCapture(uri); } catch { /* 临时文件由系统清理。 */ }
      }

      setBusy(false);
    }
  }, [busy, imageReady, layoutReady, paletteReady]);

  useEffect(() => {
    if (!visible || !autoAction || !imageReady || !layoutReady || !paletteReady || busy || handledAction.current === autoAction.id) return;
    handledAction.current = autoAction.id;
    void perform(autoAction.action);
  }, [visible, autoAction, imageReady, layoutReady, paletteReady, busy, perform]);

  return (
    <Dialog visible={visible} onDismiss={() => { if (!busy) onDismiss(); }}>
      <Dialog.Title>{lyrics ? '分享歌词' : '分享歌曲'}</Dialog.Title>
      <Dialog.ScrollArea>
        <ScrollView contentContainerStyle={styles.preview}>
          {visible ? <View ref={card} collapsable={false} style={[styles.card, { backgroundColor }]} onLayout={() => setLayoutReady(true)}>
            <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
              <Defs><LinearGradient id="share-card-shade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000" stopOpacity={lyrics ? 0.1 : 0} /><Stop offset="1" stopColor="#000" stopOpacity={lyrics ? 0.4 : 0.6} /></LinearGradient></Defs>
              <Rect width="100%" height="100%" fill="url(#share-card-shade)" />
            </Svg>
            <View style={lyrics ? styles.lyricHeader : undefined}>
              {video.pic ? (
                <Image source={{ uri: video.pic.startsWith('//') ? `https:${video.pic}` : video.pic, headers: mediaHeaders }} style={lyrics ? styles.lyricCover : styles.cover} onLoadEnd={() => setImageReady(true)} />
              ) : <View style={lyrics ? styles.lyricCover : styles.cover} />}
              <View style={lyrics ? styles.lyricTrack : undefined}>
                <Text style={styles.title}>{video.title}</Text>
                <Text style={styles.artist}>{video.author}</Text>
              </View>
            </View>
            {lyrics?.map(line => (
              <View key={`${line.startTime}:${line.endTime}:${line.content}`} style={styles.lyricLine}>
                <Text style={styles.lyricText}>{line.content}</Text>
                {line.translations?.[0] || line.translation ? <Text style={styles.artist}>{line.translations?.[0] || line.translation}</Text> : null}
              </View>
            ))}
            <View style={styles.footer}>
              <Svg width={80} height={80} viewBox={`0 0 ${qr.modules.size + 8} ${qr.modules.size + 8}`}>
                <Rect width="100%" height="100%" fill="white" />
                {Array.from({ length: qr.modules.size }, (_row, row) => Array.from({ length: qr.modules.size }, (_column, column) => qr.modules.get(row, column) ? <Rect key={`${row}:${column}`} x={column + 4} y={row + 4} width={1} height={1} fill="black" /> : null))}
              </Svg>
              <View style={styles.caption}><Text style={styles.artist}>长按识别二维码</Text><Text style={styles.artist}>一起来听歌！</Text><Text style={styles.brand}>BBPLAYER</Text></View>
            </View>
          </View> : null}
          {error ? <Text accessibilityRole="alert">{error}</Text> : null}
          {message ? <Text>{message}</Text> : null}
        </ScrollView>
      </Dialog.ScrollArea>
      <Dialog.Actions>
        <Button disabled={busy} onPress={onDismiss}>关闭</Button>
        <Button disabled={busy || !imageReady || !layoutReady || !paletteReady} onPress={() => void perform('save')}>保存</Button>
        <Button mode="contained" disabled={busy || !imageReady || !layoutReady || !paletteReady} loading={busy} onPress={() => void perform('share')}>分享</Button>
      </Dialog.Actions>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', paddingVertical: 12 },
  card: { width: 280, padding: 24, backgroundColor: '#41354e', gap: 12 },
  cover: { width: '100%', aspectRatio: 1, borderRadius: 40, backgroundColor: '#71667b' },
  lyricHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lyricCover: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#71667b' },
  lyricTrack: { flex: 1 },
  lyricLine: { gap: 4, paddingVertical: 4 },
  lyricText: { color: '#fff', fontSize: 19, fontWeight: 'bold' },
  title: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  artist: { color: '#e8dfea', fontSize: 13 },
  footer: { marginTop: 8, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#978b9c', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  caption: { alignItems: 'flex-end', gap: 4 },
  brand: { color: '#fff', fontWeight: '900', letterSpacing: 1 },
});
