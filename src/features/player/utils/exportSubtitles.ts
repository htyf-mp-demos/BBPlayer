import * as FS from '@dr.pogodin/react-native-fs';
import { saveDocuments } from '@react-native-documents/picker';
import { htyf } from '../../../../app.json';
import type { LyricLine } from '@bbplayer/splash';
import { subtitlesToLrc } from './subtitles';

export async function exportSubtitles(
  lines: LyricLine[],
  title: string,
  language: string,
) {
  if (!lines.length) throw new Error('当前字幕暂无可导出的内容');
  const safe = (value: string, length: number) =>
    Array.from(value.replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g, '-').trim())
      .slice(0, length)
      .join('');
  const filename = `${safe(title, 50) || 'B站字幕'} - ${safe(language, 20) || '字幕'}.lrc`;
  const directory = `${FS.CachesDirectoryPath}/${htyf.appid}/subtitle`;
  const path = `${directory}/subtitle-${Date.now()}.lrc`;
  await FS.mkdir(directory);
  try {
    await FS.writeFile(path, subtitlesToLrc(lines, title), 'utf8');
    const result = await saveDocuments({
      sourceUris: [encodeURI(`file://${path}`)],
      fileName: filename,
      mimeType: 'text/plain',
      copy: true,
    });
    if (result[0].error) throw new Error(result[0].error);
  } finally {
    if (await FS.exists(path)) await FS.unlink(path);
  }
}
