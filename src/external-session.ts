import type { ExternalPlaylist, ExternalTrack } from './external-playlist';
import type { VideoResult } from './bilibili';

export type ExternalMatches = (VideoResult | null | undefined)[];
export interface ExternalSession {
  version: 1;
  playlist: ExternalPlaylist;
  results: Record<string, VideoResult | null>;
}

function validTrack(value: unknown): value is ExternalTrack {
  if (!value || typeof value !== 'object') return false;
  const track = value as ExternalTrack;
  return (
    typeof track.title === 'string' &&
    Array.isArray(track.artists) &&
    track.artists.every(artist => typeof artist === 'string') &&
    typeof track.album === 'string' &&
    typeof track.duration === 'number' &&
    Number.isFinite(track.duration) &&
    (track.translatedTitle === undefined ||
      typeof track.translatedTitle === 'string') &&
    (track.coverUrl === undefined || typeof track.coverUrl === 'string')
  );
}
function validVideo(value: unknown): value is VideoResult {
  if (!value || typeof value !== 'object') return false;
  const video = value as VideoResult;
  return (
    typeof video.bvid === 'string' &&
    /^BV[0-9A-Za-z]+$/.test(video.bvid) &&
    typeof video.title === 'string' &&
    typeof video.author === 'string'
  );
}
export function parseExternalSession(
  raw: string | undefined,
): ExternalSession | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as ExternalSession;
    if (
      data.version !== 1 ||
      !data.playlist ||
      typeof data.playlist.title !== 'string' ||
      typeof data.playlist.author !== 'string' ||
      (data.playlist.coverUrl !== undefined &&
        typeof data.playlist.coverUrl !== 'string') ||
      !Number.isFinite(data.playlist.trackCount) ||
      !Array.isArray(data.playlist.tracks) ||
      !data.playlist.tracks.every(validTrack) ||
      !data.results ||
      typeof data.results !== 'object' ||
      Array.isArray(data.results)
    )
      return null;
    if (
      Object.entries(data.results).some(
        ([key, value]) =>
          !/^(0|[1-9]\d*)$/.test(key) ||
          Number(key) >= data.playlist.tracks.length ||
          (value !== null && !validVideo(value)),
      )
    )
      return null;
    return data;
  } catch {
    return null;
  }
}
function identity(track: ExternalTrack) {
  return JSON.stringify([
    track.title,
    track.artists,
    track.album,
    track.duration,
    track.translatedTitle ?? '',
  ]);
}
/** 只恢复仍在相同位置且信息一致的曲目，避免外部歌单变化后错配。 */
export function restoreExternalMatches(
  playlist: ExternalPlaylist,
  session: ExternalSession | null,
): ExternalMatches {
  return playlist.tracks.map((track, index) =>
    session &&
    session.playlist.tracks[index] &&
    identity(track) === identity(session.playlist.tracks[index]) &&
    Object.hasOwn(session.results, index)
      ? session.results[index]
      : undefined,
  );
}
export function serializeExternalSession(
  playlist: ExternalPlaylist,
  matches: ExternalMatches,
): string {
  const results: Record<string, VideoResult | null> = {};
  for (let index = 0; index < playlist.tracks.length; index++)
    if (matches[index] !== undefined) results[index] = matches[index]!;
  return JSON.stringify({
    version: 1,
    playlist,
    results,
  } satisfies ExternalSession);
}
