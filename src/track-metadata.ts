import type { QueueTrack } from './downloads/queue';

export interface TrackMetadata {
  title: string;
  /** null explicitly clears the cover. */
  cover: string | null;
  /** Original values allow switching from an edited part to an unedited part. */
  source?: { title: string; cover: string | null };
}

/** An explicit CID identifies one part; an absent CID is an unresolved video entry. */
export function metadataKey(bvid: string, cid?: number): string {
  if (!/^BV[0-9A-Za-z]+$/.test(bvid) || (cid !== undefined && (!Number.isSafeInteger(cid) || cid <= 0))) {
    throw new Error('歌曲标识无效');
  }

  return `track.metadata.${bvid}.${cid ?? 'video'}`;
}

/** Parse persisted or restored user edits without trusting stored JSON. */
export function parseTrackMetadata(raw: string | undefined): TrackMetadata | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('title' in value) || !('cover' in value)) return null;
    if (typeof value.title !== 'string' || !value.title.trim() || (value.cover !== null && typeof value.cover !== 'string')) return null;

    const source = 'source' in value ? value.source : undefined;
    const result: TrackMetadata = { title: value.title.trim(), cover: value.cover === null || !value.cover.trim() ? null : value.cover.trim() };
    if (source !== undefined) {
      if (!source || typeof source !== 'object' || !('title' in source) || typeof source.title !== 'string' || !('cover' in source) || (source.cover !== null && typeof source.cover !== 'string')) return null;
      result.source = { title: source.title, cover: source.cover };
    }

    return result;
  } catch {
    return null;
  }
}

/** Replace a previous part's edit with the next part's edit or its original values. */
export function metadataForPartSwitch(current: TrackMetadata, previous: TrackMetadata | null, next: TrackMetadata | null): TrackMetadata {
  if (next) return next;
  if (previous?.source && current.title === previous.title && current.cover === previous.cover) return previous.source;

  return current;
}

/** Only an exact part is edited; another part of the same video is unchanged. */
export function applyTrackMetadata<T extends QueueTrack>(track: T, metadata: TrackMetadata): T {
  return { ...track, title: metadata.title, pic: metadata.cover ?? undefined };
}

export function queueTrackCid(track: QueueTrack): number | undefined {
  return track.queueCid ?? track.cid;
}
