/** 在共享歌单元数据请求失败或进程中断后可重复提交的本地意图。 */
export interface PendingSharedTitle {
  id: string;
  accountId: string;
  shareId: string;
  title: string;
  description?: string;
  coverUrl?: string;
}

export function queueTitle(items: PendingSharedTitle[], next: PendingSharedTitle) {
  return [...items.filter(item => item.accountId !== next.accountId || item.shareId !== next.shareId), next];
}

/** 只确认已提交的版本，不能删除请求期间产生的新编辑。 */
export function acknowledgeTitle(items: PendingSharedTitle[], sent: PendingSharedTitle) {
  return items.filter(item => !(item.accountId === sent.accountId && item.shareId === sent.shareId && item.id === sent.id));
}

export function pendingTitle(items: PendingSharedTitle[], accountId: string | undefined, shareId: string | undefined) {
  return items.find(item => item.accountId === accountId && item.shareId === shareId);
}

export function applyPendingTitles<T extends { title: string; description?: string; coverUrl?: string; shareAccountId?: string; shareId?: string }>(playlists: T[], items: PendingSharedTitle[]): T[] {
  return playlists.map(playlist => {
    const pending = pendingTitle(items, playlist.shareAccountId, playlist.shareId);

    return pending ? { ...playlist, title: pending.title, description: pending.description ?? playlist.description, coverUrl: pending.coverUrl ?? playlist.coverUrl } : playlist;
  });
}
