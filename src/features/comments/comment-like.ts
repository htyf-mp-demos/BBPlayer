/** Apply an optimistic like or undo it only while the same optimistic state is visible. */
export function updateCommentLike<T extends { rpid: number; action?: number; like: number }>(
  comment: T,
  rpid: number,
  from: 0 | 1,
  to: 0 | 1,
): T {
  if (comment.rpid !== rpid || (comment.action === 1 ? 1 : 0) !== from || from === to) return comment;

  return { ...comment, action: to, like: Math.max(0, (comment.like || 0) + (to === 1 ? 1 : -1)) };
}

/** Restore the captured count only if a newer refresh has not changed the visible like state. */
export function rollbackCommentLike<T extends { rpid: number; action?: number; like: number }>(comment: T, original: T, from: 0 | 1, to: 0 | 1): T {
  const optimistic = updateCommentLike(original, original.rpid, from, to);

  if (comment.rpid !== original.rpid || (comment.action === 1 ? 1 : 0) !== to || comment.like !== optimistic.like) return comment;

  return { ...comment, action: original.action, like: original.like };
}
