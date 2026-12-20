import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDownloadService, downloadId } from '../src/downloads/service.ts';
import { downloadQueue, findQueueTrack } from '../src/downloads/queue.ts';

test('队列定位兼容普通 CID 与专用分 P CID', () => {
  const queue = [
    { bvid: 'BV123', title: '第一集', author: '作者', cid: 11 },
    { bvid: 'BV123', title: '第二集', author: '作者', cid: 22 },
    { bvid: 'BV123', title: '第三集', author: '作者', cid: 11, queueCid: 33 },
  ];
  assert.equal(findQueueTrack(queue, 'BV123', 22), 1);
  assert.equal(findQueueTrack(queue, 'BV123', 33), 2);
  assert.equal(findQueueTrack(queue, 'BV123', 11), 0);
  assert.equal(findQueueTrack(queue, 'BV123', 44), -1);
  assert.equal(findQueueTrack(queue, 'BV456', 11), -1);
  assert.equal(findQueueTrack([{ bvid: 'BV123', title: '视频', author: '作者' }], 'BV123', 44), 0);
});

const video = { bvid: 'BV123', title: '歌曲', author: '作者' };
const part = { cid: 42, page: 1, part: '第一集' };

test('下载并发上限可调整，降低上限不会中止正在下载的任务', async () => {
  const pending = new Map();
  const service = createDownloadService({
    read: () => [],
    write() {},
    directory: '/app',
    mkdir: async () => {},
    exists: async () => false,
    unlink: async () => {},
    move: async () => {},
    resolve: async (_video, part) => [`https://example.com/${part.cid}`],
    download: url => ({
      promise: new Promise(resolve => pending.set(url, resolve)),
      stop() {},
    }),
  });
  service.setParallelism(2);
  service.enqueueMany(
    video,
    [42, 43, 44].map((cid, index) => ({
      cid,
      page: index + 1,
      part: String(cid),
    })),
  );
  await until(
    service,
    tasks => tasks.filter(task => task.state === 'downloading').length === 2,
  );
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(pending.size, 2);
  service.setParallelism(1);
  pending.get('https://example.com/42')({ statusCode: 200, bytesWritten: 10 });
  await until(service, tasks => tasks[0].state === 'completed');
  assert.equal(service.snapshot()[2].state, 'queued');
  pending.get('https://example.com/43')({ statusCode: 200, bytesWritten: 10 });
  await until(service, tasks => tasks[2].state === 'downloading');
  await new Promise(resolve => setImmediate(resolve));
  pending.get('https://example.com/44')({ statusCode: 200, bytesWritten: 10 });
  await until(service, tasks =>
    tasks.every(task => task.state === 'completed'),
  );
  assert.throws(() => service.setParallelism(4), /无效/);
});

test('停止并发任务只影响指定任务，释放位置后继续队列', async () => {
  const pending = new Map();
  const service = createDownloadService({
    read: () => [],
    write() {},
    directory: '/app',
    mkdir: async () => {},
    exists: async () => false,
    unlink: async () => {},
    move: async () => {},
    resolve: async (_video, part) => [`https://example.com/${part.cid}`],
    download: url => {
      let complete, reject;
      const promise = new Promise((resolve, fail) => {
        complete = resolve;
        reject = fail;
      });
      pending.set(url, complete);
      return { promise, stop: () => reject(new Error('stopped')) };
    },
  });
  service.setParallelism(2);
  service.enqueueMany(
    video,
    [42, 43, 44].map((cid, index) => ({
      cid,
      page: index + 1,
      part: String(cid),
    })),
  );
  await until(
    service,
    tasks => tasks.filter(task => task.state === 'downloading').length === 2,
  );
  await new Promise(resolve => setImmediate(resolve));
  service.stop('BV123_42');
  await until(
    service,
    tasks => tasks[0].state === 'stopped' && tasks[2].state === 'downloading',
  );
  assert.equal(service.snapshot()[1].state, 'downloading');
  await new Promise(resolve => setImmediate(resolve));
  pending.get('https://example.com/43')({ statusCode: 200, bytesWritten: 10 });
  pending.get('https://example.com/44')({ statusCode: 200, bytesWritten: 10 });
  await until(
    service,
    tasks => tasks[1].state === 'completed' && tasks[2].state === 'completed',
  );
});

function until(service, predicate) {
  if (predicate(service.snapshot())) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      unsubscribe();
      reject(new Error('下载状态超时'));
    }, 1000);
    const unsubscribe = service.subscribe(() => {
      if (predicate(service.snapshot())) {
        clearTimeout(timeout);
        unsubscribe();
        resolve();
      }
    });
  });
}

test('下载备用地址成功后才发布本地文件，并可删除', async () => {
  const files = new Set();
  let persisted = [];
  const service = createDownloadService({
    read: () => [],
    write: tasks => {
      persisted = tasks;
    },
    directory: '/app/downloads',
    mkdir: async () => {},
    exists: async path => files.has(path),
    unlink: async path => {
      files.delete(path);
    },
    move: async (from, to) => {
      assert.ok(files.delete(from));
      files.add(to);
    },
    resolve: async () => ['https://bad', 'https://good'],
    download: (url, path, progress) => {
      files.add(path);
      progress(5, 10);
      return {
        promise: Promise.resolve({
          statusCode: url.endsWith('bad') ? 403 : 200,
          bytesWritten: 10,
        }),
        stop() {},
      };
    },
  });
  service.enqueue(video, part);
  await until(service, tasks => tasks[0]?.state === 'completed');
  assert.equal(
    await service.localUri(video, part),
    'file:///app/downloads/BV123_42.m4a',
  );
  assert.equal(persisted[0].bytes, 10);
  assert.equal(files.has('/app/downloads/BV123_42.part'), false);
  await service.remove(downloadId(video, part));
  assert.equal(files.size, 0);
  assert.equal(await service.localUri(video, part), undefined);
});

test('停止任务会中断请求并保留可重试状态，重新启动时恢复中断任务', async () => {
  const initial = [
    {
      id: 'BV123_42',
      video,
      part,
      state: 'downloading',
      bytes: 5,
      total: 10,
      createdAt: 1,
    },
  ];
  const service = createDownloadService({
    read: () => initial,
    write() {},
    directory: '/app',
    mkdir: async () => {},
    exists: async () => false,
    unlink: async () => {},
    move: async () => {},
    resolve: async (_video, _part, signal) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () => reject(new Error('中止'))),
      ),
    download: () => {
      throw new Error('不应开始下载');
    },
  });
  assert.equal(service.snapshot()[0].state, 'stopped');
  service.enqueue(video, part);
  await new Promise(resolve => setImmediate(resolve));
  service.stop('BV123_42');
  await until(service, tasks => tasks[0].state === 'stopped');
  assert.throws(
    () => downloadId({ ...video, bvid: '../bad' }, part),
    /编号无效/,
  );
});

test('批量下载同一视频的多个分 P，并在离线队列中保留各自的 CID', async () => {
  const files = new Set();
  const service = createDownloadService({
    read: () => [],
    write() {},
    directory: '/app',
    mkdir: async () => {},
    exists: async path => files.has(path),
    unlink: async path => {
      files.delete(path);
    },
    move: async (from, to) => {
      files.delete(from);
      files.add(to);
    },
    resolve: async () => ['https://good'],
    download: (_url, path) => {
      files.add(path);
      return {
        promise: Promise.resolve({ statusCode: 200, bytesWritten: 8 }),
        stop() {},
      };
    },
  });
  const second = { cid: 43, page: 2, part: '第二集' };
  service.enqueueMany(video, [part, second, second]);
  await until(
    service,
    tasks =>
      tasks.length === 2 && tasks.every(task => task.state === 'completed'),
  );
  const queue = downloadQueue(service.snapshot());
  assert.deepEqual(
    queue.map(item => item.queueCid),
    [42, 43],
  );
  assert.equal(findQueueTrack(queue, video.bvid, 43), 1);
  assert.equal(queue[1].offline, true);
});

test('删除排队任务期间，队列不会抢先启动该任务', async () => {
  const files = new Set();
  let finishFirst;
  let finishRemoval;
  let starts = 0;
  const removalGate = new Promise(resolve => {
    finishRemoval = resolve;
  });
  const service = createDownloadService({
    read: () => [],
    write() {},
    directory: '/app',
    mkdir: async () => {},
    exists: async path => {
      if (path.endsWith('BV123_43.m4a')) await removalGate;
      return files.has(path);
    },
    unlink: async path => {
      files.delete(path);
    },
    move: async (from, to) => {
      files.delete(from);
      files.add(to);
    },
    resolve: async () => ['https://good'],
    download: (_url, path) => {
      starts++;
      files.add(path);
      return {
        promise: new Promise(resolve => {
          finishFirst = resolve;
        }),
        stop() {},
      };
    },
  });
  service.enqueueMany(video, [part, { cid: 43, page: 2, part: '第二集' }]);
  while (!finishFirst) await new Promise(resolve => setImmediate(resolve));
  const removal = service.remove('BV123_43');
  finishFirst({ statusCode: 200, bytesWritten: 8 });
  await until(service, tasks => tasks[0]?.state === 'completed');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(starts, 1);
  finishRemoval();
  await removal;
  assert.equal(service.snapshot().length, 1);
});
