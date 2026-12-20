export type SharedOperationKind = 'title' | 'add' | 'remove' | 'reorder';

export interface SharedSyncFailure {
  id: string;
  accountId: string;
  shareId: string;
  kind: SharedOperationKind;
  operationAt: number;
}

/** 只展示仍在队列中的对应版本，避免取消、覆盖或确认后的记录复活。 */
export function activeSyncFailures(failures: SharedSyncFailure[], pending: Pick<SharedSyncFailure, 'id' | 'accountId' | 'shareId' | 'kind'>[]) {
  const keys = new Set(pending.map(item => JSON.stringify([item.kind, item.accountId, item.shareId, item.id])));

  return failures.filter(item => keys.has(JSON.stringify([item.kind, item.accountId, item.shareId, item.id])));
}

export function putSyncFailure(failures: SharedSyncFailure[], next: SharedSyncFailure) {
  return [...failures.filter(item => !(item.id === next.id && item.accountId === next.accountId && item.shareId === next.shareId && item.kind === next.kind)), next];
}
