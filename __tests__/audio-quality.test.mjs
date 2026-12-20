import test from 'node:test';
import assert from 'node:assert/strict';
import { audioQualityLabel, normalAudioQuality, playbackAudioStreams, selectAudioStream, visibleAudioQualities } from '../src/audio-quality.ts';
import { mediaHeaders } from '../src/bilibili.ts';

void test('媒体请求头使用原版的 Referer 和浏览器 User-Agent，未显式设置 Cookie', () => {
  assert.equal(mediaHeaders.Referer, 'https://www.bilibili.com/');
  assert.match(mediaHeaders['User-Agent'], /Chrome\/155\.0\.0\.0.*Edg\/155\.0\.0\.0/);
  assert.equal(Object.keys(mediaHeaders).some(key => key.toLowerCase() === 'cookie'), false);
});

void test('杜比和无损按原版优先级选轨并在不可用时逐级回退', () => {
  const high = { id: 30280, baseUrl: 'https://example.com/high' };
  const low = { id: 30216, baseUrl: 'https://example.com/low' };
  const flac = { id: 30251, baseUrl: 'https://example.com/flac', backupUrl: ['https://example.com/backup'] };
  const dolby = { id: 30250, baseUrl: 'https://example.com/dolby' };
  const dash = { audio: [low, high], flac: { audio: flac }, dolby: { audio: [dolby] } };
  assert.equal(selectAudioStream(dash, 30250), dolby);
  assert.equal(selectAudioStream({ ...dash, dolby: { audio: [] } }, 30250), flac);
  assert.equal(selectAudioStream(dash, 30251), flac);
  assert.equal(selectAudioStream({ audio: [low, high] }, 30251), high);
  assert.equal(selectAudioStream(dash, 30216), low);
  assert.equal(selectAudioStream({ audio: [low] }, 30232), low);
  assert.equal(selectAudioStream({ audio: [high, low] }, 30232), low);
  assert.equal(selectAudioStream({ audio: [high, { id: 30232 }] }, 30216)?.id, 30232);
  assert.equal(selectAudioStream(undefined, 30250), undefined);
  assert.equal(normalAudioQuality(30250), 30280);
  assert.equal(normalAudioQuality(30251), 30280);
  assert.equal(normalAudioQuality(30232), 30232);
  assert.deepEqual(playbackAudioStreams(dash, 30250), [dolby, flac, high, low]);
  assert.deepEqual(playbackAudioStreams(dash, 30251), [flac, high, low]);
  assert.deepEqual(playbackAudioStreams({ ...dash, dolby: null }, 30250), [flac, high, low]);
  assert.deepEqual(playbackAudioStreams({ audio: [low, high] }, 30250), [high, low]);
  assert.deepEqual(playbackAudioStreams(dash, 30216), [low]);
  assert.deepEqual(playbackAudioStreams({ audio: [low, high, { id: 30232 }] }, 30280).map(item => item.id), [30280, 30232, 30216]);
});

void test('播放器与设置页按账号权限显示同一组音质', () => {
  assert.deepEqual(visibleAudioQualities(false, false).map(option => option.id), [30216, 30232]);
  assert.deepEqual(visibleAudioQualities(true, false).map(option => option.id), [30216, 30232, 30280]);
  assert.deepEqual(visibleAudioQualities(true, true).map(option => option.id), [30216, 30232, 30280, 30251, 30250]);
  assert.equal(audioQualityLabel(30250), '杜比全景声');
});

void test('音轨列表中的空项和无效 ID 不影响有效音轨回退', () => {
  const normal = { id: 30232, baseUrl: 'https://example.invalid/normal' };
  const dolby = { id: 30250, baseUrl: 'https://example.invalid/dolby' };
  const dash = { audio: [null, {}, normal], dolby: { audio: [null, dolby] }, flac: { audio: {} } };

  assert.equal(selectAudioStream(dash, 30280), normal);
  assert.deepEqual(playbackAudioStreams(dash, 30250), [dolby, normal]);
  assert.equal(selectAudioStream({ audio: {} }, 30280), undefined);
});

void test('杜比首条音轨失败后先尝试其他杜比音轨', () => {
  const first = { id: 30250, baseUrl: 'https://example.invalid/first' };
  const second = { id: 30250, baseUrl: 'https://example.invalid/second' };
  const flac = { id: 30251, baseUrl: 'https://example.invalid/flac' };
  const normal = { id: 30280, baseUrl: 'https://example.invalid/normal' };

  assert.deepEqual(playbackAudioStreams({ dolby: { audio: [first, second] }, flac: { audio: flac }, audio: [normal] }, 30250), [first, second, flac, normal]);
  assert.deepEqual(playbackAudioStreams({ dolby: { audio: [first, second] } }, 30250), [first, second]);
});

void test('音质更改仅重新加载在线曲目，并保留下载文件', async () => {
  const { qualityChangeAction } = await import('../src/audio-quality.ts');
  const state = { previous: 30280, next: 30232, hasTrack: true, offlineOnly: false };
  assert.equal(qualityChangeAction({ ...state, currentUrl: 'https://example.invalid/audio' }), 'reload');
  assert.equal(qualityChangeAction({ ...state, currentUrl: undefined }), 'reload');
  assert.equal(qualityChangeAction({ ...state, currentUrl: 'file:///sandbox/song.m4a' }), 'downloaded');
  assert.equal(qualityChangeAction({ ...state, offlineOnly: true }), 'downloaded');
  assert.equal(qualityChangeAction({ ...state, hasTrack: false }), 'no-track');
  assert.equal(qualityChangeAction({ ...state, next: 30280, reportedQuality: 30280 }), 'unchanged');
});

void test('音质降级、未知或失败时可重新尝试同一偏好，加载中避免重复请求', async () => {
  const { qualityChangeAction } = await import('../src/audio-quality.ts');
  const state = { previous: 30280, next: 30280, hasTrack: true, offlineOnly: false, currentUrl: 'https://example.invalid/audio' };
  assert.equal(qualityChangeAction({ ...state, reportedQuality: 30232 }), 'reload');
  assert.equal(qualityChangeAction({ ...state, reportedQuality: undefined }), 'reload');
  assert.equal(qualityChangeAction({ ...state, loading: true }), 'loading');
  assert.equal(qualityChangeAction({ ...state, reportedQuality: 30280 }), 'unchanged');
  assert.equal(qualityChangeAction({ ...state, currentUrl: 'file:///sandbox/song.m4a' }), 'unchanged');
  assert.equal(qualityChangeAction({ ...state, hasTrack: false }), 'unchanged');
  assert.equal(qualityChangeAction({ ...state, next: 30232, loading: true }), 'reload');
});

void test('未知接口音轨不会被展示成高品', async () => {
  const { reportedAudioQualityLabel } = await import('../src/audio-quality.ts');
  assert.equal(reportedAudioQualityLabel(30216), '省流 64k');
  assert.equal(reportedAudioQualityLabel(30250), '杜比全景声');
  assert.equal(reportedAudioQualityLabel(99999), undefined);
  assert.equal(reportedAudioQualityLabel(undefined), undefined);
});

void test('音质权限在账号资料失败时保留普通登录档位，显式失效与会员状态正确区分', async () => {
  const { resolveQualityAccount, visibleAudioQualities } = await import('../src/audio-quality.ts');
  assert.deepEqual(resolveQualityAccount(false, { isLogin: true, vipStatus: 1 }), { loggedIn: false, vip: false });
  assert.deepEqual(resolveQualityAccount(true, null), { loggedIn: true, vip: false });
  assert.deepEqual(resolveQualityAccount(true, { isLogin: false, vipStatus: 1 }), { loggedIn: false, vip: false });
  assert.deepEqual(resolveQualityAccount(true, { isLogin: true, vip: { status: 1 } }), { loggedIn: true, vip: true });
  const account = resolveQualityAccount(true);
  assert.deepEqual(visibleAudioQualities(account.loggedIn, account.vip).map(item => item.id), [30216, 30232, 30280]);
});
