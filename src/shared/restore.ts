import type { LocalPlaylist } from '../storage';
import type { Changes, ShareRole } from './api.ts';
import { applySharedChanges } from './pull.ts';

type Membership = { id: string; title: string; role: ShareRole; description?: string | null; coverUrl?: string | null };

/** 仅恢复当前账号缺失的云端歌单；逐个提交，避免覆盖并发创建的本地副本。 */
export async function restoreSharedMemberships(
  accountId: string,
  dependencies: {
    list: () => Promise<Membership[]>;
    changes: (id: string) => Promise<Changes>;
    isCurrent: () => boolean;
    read: () => LocalPlaylist[];
    update: (transform: (items: LocalPlaylist[]) => LocalPlaylist[]) => unknown;
  },
) {
  const memberships = await dependencies.list();
  let restored = 0;
  let failed = 0;
  for (const membership of memberships) {
    if (!dependencies.isCurrent()) break;
    try {
      if (dependencies.read().some(item =>
        item.id === `shared:${accountId}:${membership.id}` ||
        (item.shareId === membership.id && item.shareAccountId === accountId),
      )) continue;
      const changes = await dependencies.changes(membership.id);
      if (!dependencies.isCurrent()) break;
      const base: LocalPlaylist = {
        id: `shared:${accountId}:${membership.id}`,
        title: membership.title,
        description: membership.description ?? '',
        coverUrl: membership.coverUrl ?? '',
        tracks: [],
        shareId: membership.id,
        shareRole: membership.role,
        shareAccountId: accountId,
      };
      const playlist = applySharedChanges(base, changes, 0);
      let added = false;
      dependencies.update(items => {
        if (!dependencies.isCurrent() || items.some(item =>
          item.id === base.id || (item.shareId === membership.id && item.shareAccountId === accountId),
        )) return items;
        added = true;
        return [...items, playlist];
      });
      if (added) restored++;
    } catch {
      if (dependencies.isCurrent()) failed++;
    }
  }
  return { restored, failed };
}
