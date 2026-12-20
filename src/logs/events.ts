/** 应用边界只发送固定事件，不传递响应内容或用户数据。 */
export type RuntimeEvent =
  | 'app.started' | 'app.foreground'
  | 'player.stream.failed' | 'player.stream.fallback' | 'player.stream.ready' | 'player.stream.refresh' | 'player.cover.failed'
  | 'shared.sync.failed' | 'shared.sync.completed'
  | 'playlist.cover.failed' | 'bilibili.request.failed' | 'download.failed' | 'download.completed';

export type RuntimeLevel = 'debug' | 'info' | 'warning' | 'error';

type RuntimeSink = (level: RuntimeLevel, event: RuntimeEvent) => void;

let sink: RuntimeSink | undefined;

export function setRuntimeLogSink(next: RuntimeSink | undefined) { sink = next; }

export function emitRuntimeEvent(level: RuntimeLevel, event: RuntimeEvent) {
  try { sink?.(level, event); } catch { /* 诊断不影响业务流程。 */ }
}
