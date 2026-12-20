export interface LogStorage {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): void;
  getAllKeys(): string[];
}

const prefix = 'diagnostics.log.';
const maxCharacters = 64 * 1024;

export function logDate(date: Date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** 仅接收代码中定义的事件名，不写入 Cookie、URL 或用户输入。 */
export function appendLog(store: LogStorage, event: string, level: string, date = new Date()) {
  if (!/^[a-z][a-z0-9_.-]{0,100}$/.test(event) || !['debug', 'info', 'warning', 'error'].includes(level)) return;
  const key = `${prefix}${logDate(date)}`;
  const line = `${date.toISOString()} ${level.toUpperCase()} ${event}\n`;
  const previous = store.getString(key) ?? '';
  const combined = previous + line;
  const start = Math.max(0, combined.length - maxCharacters);
  const trimmed = start ? combined.slice(combined.indexOf('\n', start) + 1) : combined;
  store.set(key, trimmed);
}

export function todayLog(store: LogStorage, date = new Date()) {
  return store.getString(`${prefix}${logDate(date)}`) ?? '';
}

export function cleanLogs(store: LogStorage, now = new Date(), keepDays = 7) {
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - keepDays + 1);

  for (const key of store.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(key.slice(prefix.length));

    if (!match) continue;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

    if (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) continue;

    if (date < cutoff) store.remove(key);
  }
}
