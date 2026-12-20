/** 将播放位置转换为歌词时间，偏移和返回值均以秒为单位。 */
export function lyricTime(position: number, offset: number): number {
  return position - offset;
}

/** 将歌词时间转换为播放位置，避免定位到零之前。 */
export function lyricSeek(startMilliseconds: number, offset: number): number {
  return Math.max(0, startMilliseconds / 1000 + offset);
}
