/** 与原版一致，最多选择五句；返回 null 表示已达到上限。 */
export function toggleLyricSelection(current: ReadonlySet<number>, index: number): Set<number> | null {
  const next = new Set(current);

  if (next.has(index)) next.delete(index);
  else if (next.size >= 5) return null;
  else next.add(index);

  return next;
}
