interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 返回窗口逻辑点下标题可用宽度。无交集或宿主未报告胶囊时保留原布局。 */
export function titleWidth(
  element: Bounds,
  capsule?: Bounds | null,
): number | undefined {
  if (
    !capsule ||
    ![capsule.left, capsule.top, capsule.right, capsule.bottom].every(
      Number.isFinite,
    ) ||
    capsule.right <= capsule.left ||
    capsule.bottom <= capsule.top
  ) {
    return undefined;
  }
  const safeLeft = capsule.left - 8;
  if (
    element.left < capsule.right &&
    element.right > safeLeft &&
    element.top < capsule.bottom &&
    element.bottom > capsule.top
  ) {
    return Math.max(0, safeLeft - element.left);
  }
  return undefined;
}
