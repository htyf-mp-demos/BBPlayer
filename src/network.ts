/** 与原版一致：Wi-Fi 和蜂窝网络忽略可能错误的可达性结果。 */
export function isActuallyOffline(state: { type: string; isConnected: boolean | null; isInternetReachable: boolean | null }): boolean {
  if (state.isConnected === false) return true;

  if (state.type === 'wifi' || state.type === 'cellular') return false;

  return state.isInternetReachable === false;
}
