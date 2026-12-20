/** 仅展示原生错误码，避免把音频地址或服务端返回内容带入界面。 */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- 宿主在不同失败路径返回对象、字符串或空值。
export function playbackErrorMessage(error: unknown): string {
  const message = '音频流播放失败，请重试';
  const domains = ['NSURLErrorDomain', 'AVFoundationErrorDomain'];

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 原生事件可能缺少 error，须验证后读取字段。
  if (!error || typeof error !== 'object' || !('code' in error) || !('domain' in error)) return message;

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 原生事件字段来自外部。
  if (typeof error.code !== 'number' || !Number.isInteger(error.code) || typeof error.domain !== 'string' || !domains.includes(error.domain)) return message;

  return `${message}（${error.domain} ${error.code}）`;
}
