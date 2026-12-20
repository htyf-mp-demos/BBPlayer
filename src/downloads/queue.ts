import type { VideoResult } from '../bilibili';
import type { DownloadTask } from './service';

export type QueueTrack = VideoResult & { queueCid?: number; offline?: boolean };

/** 已下载分 P 各占一个队列项，同一 BV 的不同 CID 不去重。 */
export function downloadQueue(tasks: DownloadTask[]): QueueTrack[] {
  return tasks
    .filter(task => task.state === 'completed')
    .map(task => ({
      ...task.video,
      queueCid: task.part.cid,
      offline: true,
    }));
}

/** 按歌单顺序保留已下载的分 P；普通视频对应第一分 P。 */
export function offlinePlaylistQueue(tracks: QueueTrack[], tasks: DownloadTask[]): QueueTrack[] {
  return tracks.flatMap(track => {
    const cid = track.queueCid ?? track.cid;

    const task = tasks.find(item => item.state === 'completed' && item.video.bvid === track.bvid &&
      (cid === undefined ? item.part.page === 1 : item.part.cid === cid));

    return task ? [{ ...track, queueCid: task.part.cid, offline: true }] : [];
  });
}

export function findQueueTrack(
  queue: QueueTrack[],
  bvid: string,
  cid?: number,
) {
  const exact = queue.findIndex(
    item => item.bvid === bvid && (cid === undefined || (item.queueCid ?? item.cid) === cid),
  );

  if (exact >= 0) return exact;

  // 普通视频队列项没有指定分 P，允许从该视频的任一分集启动。
  return cid === undefined ? -1 : queue.findIndex(item => item.bvid === bvid && item.queueCid === undefined && item.cid === undefined);
}
