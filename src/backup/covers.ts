import type { Backup } from './format';
import { parseTrackMetadata } from '../track-metadata.ts';

/** 将用户选择的封面打包进备份，避免其他设备恢复后仍引用旧设备路径。 */
export async function embedTrackCovers(backup: Backup, root: string, readBase64: (path: string) => Promise<string>): Promise<Backup> {
  const values = { ...backup.values };
  const prefix = `file://${root}/`;
  const cache = new Map<string, Promise<string>>();
  let total = 0;

  const embed = async (cover: string | null): Promise<string | null> => {
    if (!cover?.startsWith('file://')) return cover;
    if (!cover.startsWith(prefix)) throw new Error('封面不在小程序的封面目录中，无法备份');
    const filename = cover.slice(prefix.length);
    if (!/^[a-zA-Z0-9-]+\.(?:png|jpg)$/i.test(filename)) throw new Error('封面文件名无效');
    let result = cache.get(cover);
    if (!result) {
      result = readBase64(`${root}/${filename}`).then(data => {
        total += data.length;
        if (total > 15 * 1024 * 1024) throw new Error('封面过大，备份不能超过 20 MB');
        return `data:image/${filename.endsWith('.png') ? 'png' : 'jpeg'};base64,${data}`;
      });
      cache.set(cover, result);
    }
    return result;
  };

  for (const [key, value] of Object.entries(values)) {
    if (!key.startsWith('track.metadata.') || typeof value !== 'string') continue;
    const metadata = parseTrackMetadata(value);
    if (!metadata) throw new Error('备份歌曲信息无效');
    metadata.cover = await embed(metadata.cover);
    if (metadata.source) metadata.source.cover = await embed(metadata.source.cover);
    values[key] = JSON.stringify(metadata);
  }

  if (typeof values['library.playlists'] === 'string') {
    const playlists: { coverUrl?: string }[] = JSON.parse(values['library.playlists']);

    for (const playlist of playlists) {
      if (playlist.coverUrl) playlist.coverUrl = (await embed(playlist.coverUrl)) ?? undefined;
    }
    values['library.playlists'] = JSON.stringify(playlists);
  }

  return { ...backup, values };
}
