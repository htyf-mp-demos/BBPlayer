import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSubtitle, getVideoPlayerInfo } from '../src/bilibili.ts';
import {
  selectSubtitle,
  subtitleLines,
  subtitleLinesForSelection,
  subtitleLabel,
} from '../src/features/player/utils/subtitles.ts';

test('播放器初次打开没有字幕时返回空列表，切换字幕时不显示旧数据', () => {
  assert.deepEqual(subtitleLinesForSelection(undefined, undefined), []);
  const data = { url: 'old', body: { body: [{ from: 0, to: 1, content: '歌词' }] } };
  assert.deepEqual(subtitleLinesForSelection(data, 'new'), []);
  assert.equal(subtitleLinesForSelection(data, 'old')[0].content, '歌词');
});

test('字幕语言优先保留选择，字幕行过滤无效时间并按时间排序', () => {
  const tracks = [
    {
      id: 1,
      lan: 'ai-zh',
      lan_doc: '中文',
      ai_type: 0,
      subtitle_url: '//x.hdslb.com/1',
    },
    { id: 2, lan: 'zh-CN', lan_doc: '简体', subtitle_url: '//x.hdslb.com/2' },
    { id: 3, lan: 'en', lan_doc: '英语', subtitle_url: '//x.hdslb.com/3' },
  ];
  assert.equal(selectSubtitle(tracks, 'ai-zh'), tracks[0]);
  assert.equal(selectSubtitle(tracks, 'zh-HK'), tracks[1]);
  assert.equal(subtitleLabel(tracks[0]), '中文 · 自动生成');
  const lines = subtitleLines({
    body: [
      { from: 2, to: 3, content: ' 后 ' },
      { from: 0, to: 1, content: '前' },
      { from: 3, to: 3, content: '无效' },
    ],
  });
  assert.deepEqual(
    lines.map(line => [line.startTime, line.endTime, line.content]),
    [
      [0, 1000, '前'],
      [2000, 3000, '后'],
    ],
  );
});

test('播放器返回字幕轨道，字幕下载只允许 B 站 HTTPS 且不发送凭据', async context => {
  let requests = 0;
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    requests++;
    const url = new URL(input);
    if (url.hostname === 'api.bilibili.com')
      return Response.json({
        code: 0,
        data: {
          subtitle: {
            subtitles: [
              { id: 1, lan: 'zh', subtitle_url: '//aisubtitle.hdslb.com/a' },
            ],
          },
        },
      });
    assert.equal(url.href, 'https://aisubtitle.hdslb.com/a');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.headers.Cookie, undefined);
    return Response.json({ body: [{ from: 0, to: 1, content: '你好' }] });
  });
  const signal = new AbortController().signal;
  const info = await getVideoPlayerInfo('BV1', 42, signal);
  assert.equal(
    (await getSubtitle(info.subtitle.subtitles[0].subtitle_url, signal)).body[0]
      .content,
    '你好',
  );
  await assert.rejects(
    getSubtitle('https://hdslb.com.evil.test/a', signal),
    /无效/,
  );
  await assert.rejects(getSubtitle('http://hdslb.com/a', signal), /无效/);
  assert.equal(requests, 2);
});

test('字幕导出保留时间、静默间隔和安全标题', async () => {
  const { subtitlesToLrc, subtitleParagraphs } =
    await import('../src/features/player/utils/subtitles.ts');
  const lines = subtitleLines({
    body: [
      { from: 1, to: 2, content: '第一句' },
      { from: 4, to: 5, content: '第二句' },
    ],
  });
  assert.equal(
    subtitlesToLrc(lines, '标题[测试]'),
    '[ti:标题［测试］]\n[by:BBPlayer]\n[00:01.00]第一句\n[00:02.00]\n[00:04.00]第二句\n[00:05.00]\n',
  );
  assert.equal(subtitleParagraphs(lines).length, 2);
});

void test('字幕搜索在首尾停止，时间支持长节目', async () => {
  const { subtitleSearchIndex, subtitleTimestamp } = await import('../src/features/player/utils/subtitles.ts');
  assert.equal(subtitleSearchIndex(0, -1, 3), 0);
  assert.equal(subtitleSearchIndex(0, 1, 3), 1);
  assert.equal(subtitleSearchIndex(2, 1, 3), 2);
  assert.equal(subtitleSearchIndex(3, 1, 0), 0);
  assert.equal(subtitleTimestamp(61000), '01:01');
  assert.equal(subtitleTimestamp(3661000), '1:01:01');
});
