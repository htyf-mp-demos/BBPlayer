import type { VideoResult } from './bilibili';

export interface PlayRecord {
  id?: string;
  video: VideoResult;
  cid: number;
  startTime: number;
  durationPlayed: number;
  duration?: number;
  completed: boolean;
}

/** 沿用原版按播放位置计算时长和完成阈值的规则，时间单位为秒。 */
export function makePlayRecord(
  video: VideoResult,
  cid: number,
  position: number,
  duration: number,
  now: number,
): PlayRecord {
  const played = Math.max(0, Math.floor(position));
  const length = Math.max(1, Math.floor(duration));
  const effective = Math.min(played, length);
  const threshold = Math.max(Math.floor(length * 0.9), length - 2);
  return {
    video,
    cid,
    startTime: now - played * 1000,
    durationPlayed: effective,
    duration: length,
    completed: effective >= threshold,
  };
}

/** 用于崩溃或宿主进程终止后恢复最近一次播放会话。 */
export interface PendingPlaySession {
  id: string;
  video: VideoResult;
  cid: number;
  position: number;
  duration: number;
  updatedAt: number;
}

/** 恢复检查点时使用最后一次记录时间，避免把离线时间算入播放。 */
export function recordFromSession(session: PendingPlaySession): PlayRecord {
  return {
    ...makePlayRecord(
      session.video,
      session.cid,
      session.position,
      session.duration,
      session.updatedAt,
    ),
    id: session.id,
  };
}

/** 按设备本地日期分组，保留每个播放会话。 */
export function groupHistoryByDate(records: PlayRecord[]) {
  const groups = new Map<string, PlayRecord[]>();
  for (const record of records) {
    const date = new Date(record.startTime);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }
  return [...groups.entries()].sort(([a], [b]) => b.localeCompare(a));
}

/** 统计完整播放次数，按视频及分 P 区分曲目。 */
export function completedPlayCounts(records: PlayRecord[]) {
  const tracks = new Map<
    string,
    { video: VideoResult; cid: number; count: number; duration?: number }
  >();

  for (const record of records) {
    if (!record.completed) continue;

    const key = `${record.video.bvid}:${record.cid}`;
    const existing = tracks.get(key);
    const duration = record.duration && Number.isFinite(record.duration) && record.duration > 0 ? record.duration : undefined;

    if (existing) {
      existing.count++;

      if (!existing.duration && duration) existing.duration = duration;
    } else tracks.set(key, { video: record.video, cid: record.cid, count: 1, duration });
  }

  return [...tracks.values()].sort((a, b) => b.count - a.count);
}

/** 原版按单日歌曲聚合播放次数，同一视频的不同分 P 分开计算。 */
export function dailyPlayCounts(records: PlayRecord[]) {
  const tracks = new Map<
    string,
    { video: VideoResult; cid: number; count: number; duration?: number }
  >();

  for (const record of [...records].sort((a, b) => b.startTime - a.startTime)) {
    const key = `${record.video.bvid}:${record.cid}`;
    const current = tracks.get(key);
    const duration = record.duration && Number.isFinite(record.duration) && record.duration > 0 ? record.duration : undefined;

    if (current) {
      current.count++;

      if (!current.duration && duration) current.duration = duration;
    } else tracks.set(key, { video: record.video, cid: record.cid, count: 1, duration });
  }

  return [...tracks.values()].sort((a, b) => b.count - a.count);
}

/** 对齐原版歌曲时长格式；旧记录没有有效时长时不展示。 */
export function historyTrackDuration(duration: number | undefined): string | undefined {
  if (duration === undefined || !Number.isFinite(duration) || duration <= 0) return undefined;

  const seconds = Math.floor(duration);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const text = `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;

  return hours ? `${String(hours).padStart(2, '0')}:${text}` : text;
}

/** 原版单日统计使用曲目时长；历史无时长时按零计算。 */
export function historyDuration(records: PlayRecord[], completedOnly = false) {
  return records.reduce((total, record) => {
    if (completedOnly && !record.completed) return total;
    return (
      total +
      (Number.isFinite(record.duration) ? Math.max(0, record.duration ?? 0) : 0)
    );
  }, 0);
}

/** 统计最近指定天数的实际播放秒数，视频与分 P 独立排序。 */
export function recentMostPlayed(
  records: PlayRecord[],
  now = Date.now(),
  days = 14,
  limit = 10,
) {
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  const tracks = new Map<
    string,
    { video: VideoResult; cid: number; totalDuration: number; latest: number }
  >();
  for (const record of records) {
    if (
      !Number.isFinite(record.startTime) ||
      record.startTime < cutoff ||
      record.startTime > now
    )
      continue;
    const key = `${record.video.bvid}:${record.cid}`;
    const duration = Number.isFinite(record.durationPlayed)
      ? Math.max(0, record.durationPlayed)
      : 0;
    const current = tracks.get(key);
    if (current) {
      current.totalDuration += duration;
      if (record.startTime > current.latest) {
        current.video = record.video;
        current.latest = record.startTime;
      }
    } else
      tracks.set(key, {
        video: record.video,
        cid: record.cid,
        totalDuration: duration,
        latest: record.startTime,
      });
  }
  return [...tracks.values()]
    .sort((a, b) => b.totalDuration - a.totalDuration)
    .slice(0, Math.max(0, limit));
}

/** 找到历史指定分 P，已删除的分 P 不会被误认为首集。 */
export function findHistoryPart<T extends { cid: number }>(
  parts: T[],
  cid: number,
): T | undefined {
  return parts.find(part => part.cid === cid);
}
