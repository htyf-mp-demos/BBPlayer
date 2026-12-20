import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { createSvgaHtml } from '../svga-html';
import svgaPlayer from '../vendor/svga-player.json';

/** 使用宿主 WebView 离线播放 SVGA 2.x，解析失败时不影响点赞。 */
export function ThumbUpBurst({ base64, onFinish }: { base64: string; onFinish: () => void }) {
  const html = useMemo(() => {
    try { return createSvgaHtml(base64, svgaPlayer); } catch { return ''; }
  }, [base64]);

  useEffect(() => {
    if (!html) {
      onFinish();

      return;
    }

    const timer = setTimeout(onFinish, 10000);

    return () => clearTimeout(timer);
  }, [html, onFinish]);

  if (!html) return null;

  return <View pointerEvents="none" style={{ position: 'absolute', right: -25, bottom: 40, width: 96, height: 96, zIndex: 10 }}>
    <WebView originWhitelist={['about:blank']} source={{ html }} onMessage={onFinish} scrollEnabled={false} opaque={false} style={{ backgroundColor: 'transparent' }} />
  </View>;
}
