export interface TrackResumeRecord {
  position: number;
  duration: number;
  updatedAt: number;
}

/** 已加载会话中的零位置是有效值，不能回退到尚未消费的旧断点。 */
export function snapshotPosition(session: { position: number; duration: number } | null, pending: number): number {
  const position = session && session.duration > 0 ? session.position : pending;
  return Number.isFinite(position) ? Math.max(0, position) : 0;
}

export function validTrackResume(value: unknown): value is TrackResumeRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as TrackResumeRecord;
  return (
    Number.isFinite(record.position) &&
    Number.isFinite(record.duration) &&
    Number.isFinite(record.updatedAt) &&
    record.position > 0 &&
    record.duration > 0 &&
    record.position < record.duration
  );
}

export function parseTrackResume(raw?: string): TrackResumeRecord | null {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    return validTrackResume(value) ? value : null;
  } catch {
    return null;
  }
}
