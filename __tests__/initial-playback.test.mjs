import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveInitialPlayback } from '../src/features/player/utils/initialPlayback.ts';
import { withPlaybackTimeout } from '../src/features/player/utils/requestTimeout.ts';

const hung = () => new Promise(() => {});

test('缓存检查失败时在线播放继续取流，离线播放不访问网络', async () => {
  const signal = new AbortController().signal;
  let onlineRequests = 0;
  const localFailure = async () => { throw new Error('file system unavailable'); };
  const online = async () => { onlineRequests++; return ['https://example.invalid/audio']; };

  assert.deepEqual(await resolveInitialPlayback(signal, false, localFailure, online), ['https://example.invalid/audio']);
  await assert.rejects(resolveInitialPlayback(signal, true, localFailure, online), /本地音频文件不可用/);
  assert.equal(onlineRequests, 1);
  assert.deepEqual(await resolveInitialPlayback(signal, false, async () => 'file:///track.m4a', online), ['file:///track.m4a']);
  assert.equal(onlineRequests, 1);
});

test('缓存检查尚未完成时切歌，不再发起在线取流', async () => {
  const controller = new AbortController();
  let finish;
  let onlineRequests = 0;
  const pending = resolveInitialPlayback(controller.signal, false, () => new Promise(resolve => { finish = resolve; }), async () => { onlineRequests++; return []; });

  controller.abort();
  finish(undefined);
  assert.deepEqual(await pending, []);
  assert.equal(onlineRequests, 0);
});

void test('缓存检查无响应时在线回退，离线报错；取消时不访问网络', async () => {
  let onlineRequests = 0;

  const online = async () => {
    onlineRequests++;

    return ['https://example.invalid/audio'];
  };

  const controller = new AbortController();
  const readLocal = () => withPlaybackTimeout(controller.signal, hung, 5);

  assert.deepEqual(await resolveInitialPlayback(controller.signal, false, readLocal, online), ['https://example.invalid/audio']);
  await assert.rejects(resolveInitialPlayback(controller.signal, true, readLocal, online), /本地音频文件不可用/);
  assert.equal(onlineRequests, 1);

  const pending = resolveInitialPlayback(controller.signal, false, readLocal, online);
  controller.abort();
  assert.deepEqual(await pending, []);
  assert.equal(onlineRequests, 1);
});
