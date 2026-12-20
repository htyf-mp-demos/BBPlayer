import type { VideoResult } from '../bilibili';
import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing';

// 与原版 apps/mobile/src/lib/api/bbplayer/client.ts 使用同一后端。
export const backendUrl = 'https://be.bbplayer.roitium.com';
export interface Account {
  id: string;
  username: string;
  name: string;
  face?: string | null;
}
export interface Session {
  token: string;
  account: Account;
}
export type ShareRole = 'owner' | 'editor' | 'subscriber';
export interface SharedTrack {
  unique_key: string;
  title: string;
  artist_name?: string;
  cover_url?: string;
  duration?: number;
  bilibili_bvid: string;
  bilibili_cid?: string;
  sort_key: string;
}
export interface Preview {
  playlist: {
    id: string;
    title: string;
    track_count: number;
    description?: string | null;
    cover_url?: string | null;
  };
  owner: { name: string; avatar_url?: string | null } | null;
  tracks: SharedTrack[];
  preview_limit: number;
}
export interface Changes {
  metadata: { title: string; description?: string | null; cover_url?: string | null } | null;
  tracks: (
    | { op: 'upsert'; track: Omit<SharedTrack, 'sort_key'>; sort_key: string }
    | { op: 'delete'; track_unique_key: string }
  )[];
  server_time: number;
  has_more: boolean;
}

export function shareLink(
  input: string,
): { id: string; inviteCode?: string } | null {
  const match = /https?:\/\/[^\s]+/i.exec(input);
  if (!match) return null;
  try {
    const url = new URL(match[0].replace(/[),.;!?，。！？）]+$/, ''));
    if (
      url.hostname !== 'bbplayer.roitium.com' ||
      url.pathname !== '/share/playlist'
    )
      return null;
    const id = url.searchParams.get('shareId');
    if (
      !id ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        id,
      )
    )
      return null;
    const inviteCode = url.searchParams.get('inviteCode') || undefined;
    return { id, inviteCode };
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  signal: AbortSignal,
  token?: string,
  body?: unknown,
  method = body === undefined ? 'GET' : 'POST',
): Promise<T> {
  const response = await fetch(backendUrl + path, {
    method,
    signal,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      summary?: string;
    };
    if (response.status === 401)
      throw new Error(
        token ? 'BBPlayer 登录已失效，请重新登录' : '用户名或密码错误',
      );
    if (response.status === 403) throw new Error('没有访问该共享歌单的权限');
    if (response.status === 404) throw new Error('共享歌单不存在或已删除');
    throw new Error(
      data.summary || data.error || `请求失败（HTTP ${response.status}）`,
    );
  }
  return (await response.json()) as T;
}

export function authenticate(
  username: string,
  password: string,
  register: boolean,
  signal: AbortSignal,
  profile?: { name?: string; face?: string },
) {
  return request<Session>(
    register ? '/auth/register' : '/auth/login',
    signal,
    undefined,
    { username: username.trim(), password, ...(register ? profile : {}) },
  );
}
export function getAccount(token: string, signal: AbortSignal) {
  return request<{ account: Account }>('/auth/me', signal, token);
}
export function updateProfile(
  token: string,
  name: string,
  face: string,
  signal: AbortSignal,
) {
  return request<{ account: Account }>(
    '/auth/profile',
    signal,
    token,
    { name: name.trim(), face: face.trim() || undefined },
    'PATCH',
  );
}
export function getPreview(id: string, signal: AbortSignal) {
  return request<Preview>(
    `/playlists/${encodeURIComponent(id)}/preview`,
    signal,
  );
}
export function subscribe(
  id: string,
  inviteCode: string | undefined,
  token: string,
  signal: AbortSignal,
) {
  return request<{ role: ShareRole; already_member: boolean }>(
    `/playlists/${encodeURIComponent(id)}/subscribe`,
    signal,
    token,
    inviteCode ? { invite_code: inviteCode } : {},
  );
}
export function getChanges(
  id: string,
  token: string,
  signal: AbortSignal,
  since = 0,
) {
  return request<Changes>(
    `/playlists/${encodeURIComponent(id)}/changes?since=${encodeURIComponent(String(since))}`,
    signal,
    token,
  );
}
export function getMyPlaylists(token: string, signal: AbortSignal) {
  return request<{
    playlists: { id: string; title: string; role: ShareRole; description?: string | null; coverUrl?: string | null }[];
  }>('/me/playlists', signal, token);
}

export function renameSharedPlaylist(
  id: string,
  title: string,
  token: string,
  signal: AbortSignal,
  description?: string,
  coverUrl?: string,
) {
  return request<{ playlist: { id: string; title: string } }>(
    `/playlists/${encodeURIComponent(id)}`,
    signal,
    token,
    { title, description, cover_url: coverUrl },
    'PATCH',
  );
}

export function removeSharedTracks(
  id: string,
  tracks: VideoResult[],
  token: string,
  signal: AbortSignal,
  operationAt = Date.now(),
) {
  const changes = tracks.map(track => ({
    op: 'remove' as const,
    track_unique_key:
      track.sharedUniqueKey ??
      `bilibili::${track.bvid}${track.cid ? `::${track.cid}` : ''}`,
    operation_at: operationAt,
  }));
  if (!changes.length) throw new Error('请选择要移除的歌曲');
  return request<{ applied_at: number }>(
    `/playlists/${encodeURIComponent(id)}/changes`,
    signal,
    token,
    { changes },
  );
}

/** 基于最新服务端顺序和拖放锚点计算新排序键。 */
export function planSharedReorder(
  tracks: VideoResult[],
  sourceKey: string,
  targetKey: string,
) {
  const from = tracks.findIndex(track => track.sharedUniqueKey === sourceKey);
  const to = tracks.findIndex(track => track.sharedUniqueKey === targetKey);
  if (from < 0 || to < 0) throw new Error('歌曲已被其他成员移除，请刷新歌单');
  if (from === to) return null;
  const ordered = [...tracks];
  const [moved] = ordered.splice(from, 1);
  ordered.splice(to, 0, moved);
  const upper = ordered[to - 1]?.sharedSortKey ?? null;
  const lower = ordered[to + 1]?.sharedSortKey ?? null;
  if (
    (upper !== null && lower !== null && lower >= upper) ||
    (ordered[to - 1] && upper === null) ||
    (ordered[to + 1] && lower === null)
  )
    throw new Error('歌单排序信息无效，请刷新后重试');
  return {
    track_unique_key: sourceKey,
    sort_key: generateKeyBetween(lower, upper),
  };
}

/** 根据原始拖拽方向在最新服务端顺序中重新定位。 */
export function planSharedReorderRelative(
  tracks: VideoResult[], sourceKey: string, targetKey: string, placement: 'before' | 'after',
) {
  const source = tracks.findIndex(track => track.sharedUniqueKey === sourceKey);
  const target = tracks.findIndex(track => track.sharedUniqueKey === targetKey);
  if (source < 0 || target < 0) return null;
  if (source === target) return null;
  const afterRemoval = tracks.filter((_, index) => index !== source);
  const targetIndex = afterRemoval.findIndex(track => track.sharedUniqueKey === targetKey);
  const destination = targetIndex + (placement === 'after' ? 1 : 0);
  if (destination === source) return null;
  const destinationKey = tracks[destination]?.sharedUniqueKey;
  if (!destinationKey) throw new Error('歌单排序信息无效，请刷新后重试');
  return planSharedReorder(tracks, sourceKey, destinationKey);
}

export function reorderSharedTrack(
  id: string,
  trackKey: string,
  sortKey: string,
  token: string,
  signal: AbortSignal,
  operationAt = Date.now(),
) {
  return request<{ applied_at: number }>(
    `/playlists/${encodeURIComponent(id)}/changes`,
    signal,
    token,
    {
      changes: [
        {
          op: 'reorder',
          track_unique_key: trackKey,
          sort_key: sortKey,
          operation_at: operationAt,
        },
      ],
    },
  );
}

/** 与原版生成的 bilibili unique_key 和倒序展示规则一致。 */
export function makeSharedTracks(
  tracks: VideoResult[],
  previousTop: string | null = null,
) {
  const keys = generateNKeysBetween(previousTop, null, tracks.length).reverse();
  const seen = new Set<string>();
  return tracks.map((track, index) => {
    if (
      !/^BV[0-9a-zA-Z]+$/.test(track.bvid) ||
      (track.cid !== undefined &&
        (!Number.isSafeInteger(track.cid) || track.cid <= 0))
    )
      throw new Error('歌单包含无效的视频或分 P');
    const unique_key = `bilibili::${track.bvid}${track.cid ? `::${track.cid}` : ''}`;
    if (seen.has(unique_key))
      throw new Error('歌单包含重复曲目，请先移除重复项');
    seen.add(unique_key);
    const duration =
      typeof track.duration === 'number'
        ? track.duration
        : typeof track.duration === 'string' &&
            /^\d+(?::\d+)*$/.test(track.duration)
          ? track.duration
              .split(':')
              .reduce((total, part) => total * 60 + Number(part), 0)
          : undefined;
    return {
      track: {
        unique_key,
        title: track.title,
        artist_name: track.author,
        ...(track.mid ? { artist_id: String(track.mid) } : {}),
        ...(track.pic
          ? {
              cover_url: track.pic.startsWith('//')
                ? `https:${track.pic}`
                : track.pic,
            }
          : {}),
        ...(duration !== undefined && Number.isFinite(duration) && duration >= 0
          ? { duration }
          : {}),
        bilibili_bvid: track.bvid,
        ...(track.cid ? { bilibili_cid: String(track.cid) } : {}),
      },
      sort_key: keys[index],
    };
  });
}

/** 在当前最大排序键之后插入，展示时新歌曲位于顶部。 */
export function addSharedTracks(
  id: string,
  tracks: VideoResult[],
  previousTop: string | null,
  token: string,
  signal: AbortSignal,
  operationAt = Date.now(),
) {
  const entries = makeSharedTracks(tracks, previousTop);
  const keys = entries.map(item => item.sort_key).reverse();
  const changes = entries.map((item, index) => ({
    op: 'upsert' as const,
    ...item,
    sort_key: keys[index],
    operation_at: operationAt,
  }));
  if (!changes.length) throw new Error('请选择要添加的歌曲');
  return request<{ applied_at: number }>(
    `/playlists/${encodeURIComponent(id)}/changes`,
    signal,
    token,
    { changes },
  );
}

export function createSharedPlaylist(
  title: string,
  tracks: VideoResult[],
  token: string,
  signal: AbortSignal,
  description?: string,
  coverUrl?: string,
) {
  return request<{ playlist: { id: string; updatedAt: string } }>(
    '/playlists',
    signal,
    token,
    { title, tracks: makeSharedTracks(tracks), description, cover_url: coverUrl },
  );
}
export function sharingUrl(id: string, inviteCode?: string) {
  const query = new URLSearchParams({ shareId: id });
  if (inviteCode) query.set('inviteCode', inviteCode);
  return `https://bbplayer.roitium.com/share/playlist?${query}`;
}
export function getInvite(id: string, token: string, signal: AbortSignal) {
  return request<{ editor_invite_code: string | null }>(
    `/playlists/${encodeURIComponent(id)}/invite`,
    signal,
    token,
  );
}
export function rotateInvite(id: string, token: string, signal: AbortSignal) {
  return request<{ editor_invite_code: string }>(
    `/playlists/${encodeURIComponent(id)}/invite/rotate`,
    signal,
    token,
    {},
  );
}
export function getMembers(id: string, token: string, signal: AbortSignal) {
  return request<{
    members: { account_id: string; name: string; role: ShareRole }[];
  }>(`/playlists/${encodeURIComponent(id)}/members`, signal, token);
}
export function leaveShared(
  id: string,
  role: ShareRole,
  token: string,
  signal: AbortSignal,
) {
  const suffix = role === 'owner' ? '' : '/members/me';
  return request<{ removed?: boolean; deleted?: boolean }>(
    `/playlists/${encodeURIComponent(id)}${suffix}`,
    signal,
    token,
    undefined,
    'DELETE',
  );
}

/** 与原版同步顺序一致，按服务端 sort_key 从大到小排列。 */
export function sharedVideos(
  changes: Changes,
  previous: VideoResult[] = [],
): VideoResult[] {
  const items = new Map<string, VideoResult>();
  for (const track of previous) {
    if (!track.sharedUniqueKey || typeof track.sharedSortKey !== 'string')
      throw new Error('共享歌单需要完整同步');
    items.set(track.sharedUniqueKey, track);
  }
  for (const entry of changes.tracks) {
    if (entry.op === 'delete') {
      items.delete(entry.track_unique_key);
      continue;
    }
    const { track } = entry;
    if (
      !track.unique_key ||
      !/^BV[0-9a-zA-Z]+$/.test(track.bilibili_bvid) ||
      typeof entry.sort_key !== 'string'
    )
      throw new Error('共享歌单包含无效曲目');
    const cid = Number(track.bilibili_cid);
    const old = items.get(track.unique_key);
    const nextCid = Number.isSafeInteger(cid) && cid > 0 ? cid : undefined;
    items.set(track.unique_key, {
      bvid: track.bilibili_bvid,
      title: track.title,
      author: track.artist_name || '未知作者',
      ...(track.cover_url ? { pic: track.cover_url } : {}),
      ...(track.duration !== undefined ? { duration: track.duration } : {}),
      ...(nextCid !== undefined ? { cid: nextCid } : {}),
      ...(old?.bvid === track.bilibili_bvid && old.cid === nextCid && old.mainTrackTitle
        ? { mainTrackTitle: old.mainTrackTitle }
        : {}),
      sharedUniqueKey: track.unique_key,
      sharedSortKey: entry.sort_key,
    });
  }
  return [...items.values()].sort((a, b) =>
    a.sharedSortKey === b.sharedSortKey
      ? 0
      : a.sharedSortKey! > b.sharedSortKey!
        ? -1
        : 1,
  );
}
