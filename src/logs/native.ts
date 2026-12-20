import { logger, type transportFunctionType } from '@bbplayer/logs';
import * as FS from '@dr.pogodin/react-native-fs';
import Share from 'react-native-share';
import { htyf } from '../../app.json';
import { storage } from '../storage';
import { appendLog, cleanLogs, logDate, todayLog } from './store';
import { setRuntimeLogSink, type RuntimeEvent, type RuntimeLevel } from './events';

const transport: transportFunctionType<object> = ({ rawMsg, level }) => {
  const event = Array.isArray(rawMsg) ? rawMsg[0] : rawMsg;

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- 工作区日志 transport 接收 unknown，在写入前校验边界。
  if (typeof event !== 'string') return;

  try { appendLog(storage, event, level.text); } catch { /* 日志存储失败不能影响播放。 */ }
};

const sink = logger.createLogger({
  severity: storage.getBoolean('diagnostics.debug') ? 'debug' : 'info',
  levels: { debug: 0, info: 1, warning: 2, error: 3 },
  transport,
  async: false,
});

export function logRuntime(level: RuntimeLevel, event: RuntimeEvent) {
  try { sink[level](event); } catch { /* 日志故障不能影响应用功能。 */ }
}

setRuntimeLogSink(logRuntime);

export function readDebugLogging() { return storage.getBoolean('diagnostics.debug') ?? false; }

export function setDebugLogging(enabled: boolean) {
  storage.set('diagnostics.debug', enabled);
  sink.setSeverity(enabled ? 'debug' : 'info');
}

export function initializeLogs() {
  try { cleanLogs(storage); } catch { /* 保留日志，稍后重试清理。 */ }

  logRuntime('info', 'app.started');
}

export async function shareTodayLog() {
  const data = todayLog(storage);

  if (!data) throw new Error('无法分享日志：未找到今日运行日志');
  const directory = `${FS.CachesDirectoryPath}/${htyf.appid}/logs`;
  const path = `${directory}/${logDate(new Date())}.log`;
  await FS.mkdir(directory);

  try {
    await FS.writeFile(path, data, 'utf8');
    await Share.open({ url: encodeURI(`file://${path}`), type: 'text/plain', failOnCancel: false });
  } finally {
    if (await FS.exists(path)) await FS.unlink(path);
  }
}
