export type PlayerMode = 'music' | 'podcast';
export type PlayerPreference = 'inherit' | PlayerMode;

/** 新队列使用歌单偏好；未指定时按起播时的全局设置解析。 */
export function resolvePlayerMode(
  preference: PlayerPreference | undefined,
  fallback: PlayerMode,
): PlayerMode {
  return preference === 'music' || preference === 'podcast'
    ? preference
    : fallback;
}
