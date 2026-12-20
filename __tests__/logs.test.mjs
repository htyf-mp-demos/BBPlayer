import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendLog, cleanLogs, logDate, todayLog } from '../src/logs/store.ts';
import { setRuntimeLogSink } from '../src/logs/events.ts';
import { getAccount, setApiCookie } from '../src/bilibili.ts';
import { createDownloadDiagnostics } from '../src/downloads/diagnostics.ts';

function store() {
  const values = new Map();

  return { values, getString: key => values.get(key), set: (key, value) => values.set(key, value), remove: key => values.delete(key), getAllKeys: () => [...values.keys()] };
}

void test('运行日志按本地日期隔离，拒绝包含用户输入的事件并限制大小', () => {
  const data = store();
  const date = new Date(2026, 10, 29, 12);
  appendLog(data, 'player.stream.failed', 'error', date);
  appendLog(data, 'cookie=secret', 'info', date);
  assert.match(todayLog(data, date), /ERROR player\.stream\.failed/);
  assert.doesNotMatch(todayLog(data, date), /secret/);
  assert.equal(logDate(date), '2026-11-29');

  for (let index = 0; index < 3000; index++) appendLog(data, 'app.foreground', 'debug', date);
  assert.ok(todayLog(data, date).length <= 64 * 1024);
  assert.match(todayLog(data, date), /^\d{4}-/);
});

void test('B 站失败只记录固定事件，取消请求不记录凭据或用户数据', async context => {
  const events = [];
  setRuntimeLogSink((level, event) => events.push([level, event]));
  setApiCookie('SESSDATA=secret');
  context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));

  try {
    await assert.rejects(getAccount(new AbortController().signal), /503/);
    const canceled = new AbortController();
    canceled.abort();
    await assert.rejects(getAccount(canceled.signal));
    assert.deepEqual(events, [['warning', 'bilibili.request.failed']]);
    assert.doesNotMatch(JSON.stringify(events), /secret|SESSDATA/);
  } finally {
    setRuntimeLogSink(undefined);
    setApiCookie('');
  }
});

void test('下载诊断只在状态变化时记录，不记录任务内容', () => {
  const events = [];
  const observe = createDownloadDiagnostics([], event => events.push(event));
  const task = { id: 'private-id', state: 'downloading' };
  observe([task]);
  observe([{ ...task, state: 'failed' }]);
  observe([{ ...task, state: 'failed' }]);
  observe([task]);
  observe([{ ...task, state: 'completed' }]);
  assert.deepEqual(events, ['download.failed', 'download.completed']);
  assert.doesNotMatch(JSON.stringify(events), /private-id/);
});

void test('只清理七天之前的有效日志日期，不删除其他数据', () => {
  const data = store();
  data.set('diagnostics.log.2026-11-22', 'old');
  data.set('diagnostics.log.2026-11-23', 'recent');
  data.set('diagnostics.log.2026-2-31', 'invalid');
  data.set('library.playlists', 'keep');
  cleanLogs(data, new Date(2026, 10, 29, 12));
  assert.equal(data.getString('diagnostics.log.2026-11-22'), undefined);
  assert.equal(data.getString('diagnostics.log.2026-11-23'), 'recent');
  assert.equal(data.getString('diagnostics.log.2026-2-31'), 'invalid');
  assert.equal(data.getString('library.playlists'), 'keep');
});
