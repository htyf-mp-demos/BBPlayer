import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportDownloads, exportFileName } from '../src/downloads/export.ts';

const makeTask = (cid, title) => ({
  id: `BV123_${cid}`,
  video: { bvid: 'BV123', title, author: '作者' },
  part: { cid, page: cid, part: '分/集' },
  state: 'completed',
  bytes: 1,
  total: 1,
  createdAt: 1,
});

test('导出逐项统计失败并清理临时文件，文件名不包含路径字符', async () => {
  const tasks = [
    makeTask(1, '../歌'),
    makeTask(2, '歌二'),
    makeTask(3, '歌三'),
  ];
  const cleaned = [],
    saved = [];
  assert.ok(!exportFileName(tasks[0]).includes('/'));
  const result = await exportDownloads(
    tasks,
    {
      prepare: async (task, filename) => {
        if (task.id.endsWith('_2')) throw new Error('文件缺失');
        return filename;
      },
      save: async path => {
        saved.push(path);
      },
      cleanup: async path => {
        cleaned.push(path);
      },
      isCanceled: () => false,
    },
    new AbortController().signal,
    () => {},
  );
  assert.equal(result.succeeded, 2);
  assert.equal(result.failures.length, 1);
  assert.deepEqual(cleaned, saved);
  assert.equal(result.cancelled, false);
});

test('取消系统保存后停止后续任务并清理当前临时文件', async () => {
  const tasks = [makeTask(1, '一'), makeTask(2, '二')];
  const cleaned = [];
  let prepared = 0;
  const result = await exportDownloads(
    tasks,
    {
      prepare: async () => {
        prepared++;
        return 'temp';
      },
      save: async () => {
        throw new Error('cancel');
      },
      cleanup: async path => {
        cleaned.push(path);
      },
      isCanceled: error => error.message === 'cancel',
    },
    new AbortController().signal,
    () => {},
  );
  assert.equal(prepared, 1);
  assert.deepEqual(cleaned, ['temp']);
  assert.equal(result.cancelled, true);
  assert.equal(result.succeeded, 0);
});

test('文件名模板替换原版变量、过滤路径字符并限制 UTF-8 长度', () => {
  const task = makeTask(42, '歌/{artist}');
  assert.equal(exportFileName(task, '{name} - {artist} - {bvid} - {cid} - {id}'), '歌_{artist} - 作者 - BV123 - 42 - bilibili__BV123__42.m4a');
  assert.equal(exportFileName(task, '无变量'), '歌_{artist}.m4a');
  assert.equal(exportFileName(task, ''), '歌_{artist}.m4a');
  const longName = exportFileName(makeTask(1, '歌😀'.repeat(100)));
  assert.ok(Buffer.byteLength(longName, 'utf8') <= 204);
  assert.ok(!longName.includes('\ufffd'));
});

test('批量导出使用传入的模板和实际音频扩展名', async () => {
  const names = [];
  const result = await exportDownloads([makeTask(1, '歌曲')], {
    prepare: async (_task, filename) => { assert.equal(filename, '作者 - 歌曲.m4a'); return '/tmp/audio.flac'; },
    save: async (_path, filename) => { names.push(filename); },
    cleanup: async () => {},
    isCanceled: () => false,
  }, new AbortController().signal, () => {}, '{artist} - {name}');
  assert.deepEqual(names, ['作者 - 歌曲.flac']);
  assert.equal(result.succeeded, 1);
});
