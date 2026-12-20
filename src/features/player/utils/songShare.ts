import type { Part, VideoResult } from '../../../bilibili';

/** 与原版分享页使用相同的 track unique key 和分 P 参数。 */
export function songShareUrl(video: VideoResult, part?: Part): string {
  const key = `bilibili::${video.bvid}${part?.cid ? `::${part.cid}` : ''}`;
  const url = `https://bbplayer.roitium.com/share/track?id=${encodeURIComponent(key)}&title=${encodeURIComponent(video.title)}&cover=${encodeURIComponent(video.pic ?? '')}`;

  return part?.page ? `${url}&p=${part.page}` : url;
}
