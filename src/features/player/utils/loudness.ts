/** 原版按 -14 LUFS 衰减较响的歌曲，不放大较安静的歌曲。 */
export function loudnessVolume(measured: number | undefined, enabled: boolean): number {
  if (!enabled || measured === undefined || !Number.isFinite(measured) || measured === 0) return 1;

  return Math.min(1, Math.pow(10, (-14 - measured) / 20));
}
