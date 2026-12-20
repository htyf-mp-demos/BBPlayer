import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  authenticate,
  getChanges,
  getPreview,
  shareLink,
  sharedVideos,
  subscribe,
} from '../src/shared/api.ts';

const id = '12345678-1234-1234-1234-123456789abc';
void test('共享增量刷新保留同一分集的本地主标题，不串到其他分集', async () => {
  const { sharedVideos } = await import('../src/shared/api.ts');
  const previous = [{ bvid: 'BV123', cid: 1, title: '旧标题', author: '作者', mainTrackTitle: '主标题', sharedUniqueKey: 'key', sharedSortKey: 'a0' }];
  const changes = cid => ({ tracks: [{ op: 'upsert', sort_key: 'a1', track: { unique_key: 'key', bilibili_bvid: 'BV123', bilibili_cid: cid, title: '新标题' } }] });
  assert.equal(sharedVideos(changes('1'), previous)[0].mainTrackTitle, '主标题');
  assert.equal(sharedVideos(changes('2'), previous)[0].mainTrackTitle, undefined);
});

test('识别原版分享链接和邀请码，拒绝其他站点', () => {
  assert.deepEqual(
    shareLink(
      `分享 https://bbplayer.roitium.com/share/playlist?shareId=${id}&inviteCode=abc`,
    ),
    { id, inviteCode: 'abc' },
  );
  assert.equal(
    shareLink(`https://example.com/share/playlist?shareId=${id}`),
    null,
  );
  assert.equal(
    shareLink('https://bbplayer.roitium.com/share/playlist?shareId=invalid'),
    null,
  );
});

test('账号、预览和订阅请求沿用原版协议并按服务端顺序保留分 P', async context => {
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (url.pathname === '/auth/login') {
      assert.deepEqual(JSON.parse(options.body), {
        username: 'user',
        password: 'password',
      });
      return Response.json({
        token: 'token',
        account: { id: 'user-id', username: 'user', name: '用户' },
      });
    }
    if (url.pathname.endsWith('/preview'))
      return Response.json({
        playlist: { id, title: '歌单', track_count: 2 },
        owner: null,
        tracks: [],
        preview_limit: 30,
      });
    assert.equal(options.headers.Authorization, 'Bearer token');
    if (url.pathname.endsWith('/subscribe')) {
      assert.deepEqual(JSON.parse(options.body), { invite_code: 'abc' });
      return Response.json(
        { role: 'editor', already_member: false },
        { status: 201 },
      );
    }
    assert.equal(url.searchParams.get('since'), '0');
    return Response.json({
      metadata: { title: '歌单' },
      tracks: [
        {
          op: 'upsert',
          sort_key: 'a0',
          track: {
            unique_key: 'a',
            title: '第一集',
            bilibili_bvid: 'BV123',
            bilibili_cid: '1',
          },
        },
        {
          op: 'upsert',
          sort_key: 'a1',
          track: {
            unique_key: 'b',
            title: '第二集',
            cover_url: 'https://example.com/cover.jpg',
            duration: 120,
            bilibili_bvid: 'BV123',
            bilibili_cid: '2',
          },
        },
        { op: 'delete', track_unique_key: 'removed' },
      ],
      server_time: 100,
      has_more: false,
    });
  });
  const { signal } = new AbortController();
  const session = await authenticate(' user ', 'password', false, signal);
  assert.equal((await getPreview(id, signal)).playlist.track_count, 2);
  assert.equal(
    (await subscribe(id, 'abc', session.token, signal)).role,
    'editor',
  );
  const videos = sharedVideos(await getChanges(id, session.token, signal));
  assert.deepEqual(
    videos.map(item => item.cid),
    [2, 1],
  );
  assert.equal(videos[0].pic, 'https://example.com/cover.jpg');
  assert.equal(videos[0].duration, 120);
});

test('账号注册和资料更新按原版协议传递昵称头像', async context => {
  const { updateProfile } = await import('../src/shared/api.ts');
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const path = new URL(input).pathname;
    if (path === '/auth/register') {
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), {
        username: 'user',
        password: 'password',
        name: '昵称',
        face: 'https://example.com/a.jpg',
      });
      return Response.json({
        token: 'token',
        account: { id: 'u', username: 'user', name: '昵称' },
      });
    }
    assert.equal(path, '/auth/profile');
    assert.equal(options.method, 'PATCH');
    assert.equal(options.headers.Authorization, 'Bearer token');
    assert.deepEqual(JSON.parse(options.body), {
      name: '新昵称',
      face: 'https://example.com/b.jpg',
    });
    return Response.json({
      account: { id: 'u', username: 'user', name: '新昵称' },
    });
  });
  const { signal } = new AbortController();
  await authenticate(' user ', 'password', true, signal, {
    name: '昵称',
    face: 'https://example.com/a.jpg',
  });
  assert.equal(
    (
      await updateProfile(
        'token',
        ' 新昵称 ',
        ' https://example.com/b.jpg ',
        signal,
      )
    ).account.name,
    '新昵称',
  );
});

test('共享歌单上传保留封面与时长，退出请求按成员身份使用正确接口', async context => {
  const { createSharedPlaylist, leaveShared } =
    await import('../src/shared/api.ts');
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    calls.push({
      path: new URL(input).pathname,
      method: options.method,
      body: options.body && JSON.parse(options.body),
    });
    return Response.json(
      options.method === 'POST'
        ? { playlist: { id: 'p', updatedAt: 'now' } }
        : { removed: true },
    );
  });
  const signal = new AbortController().signal;
  await createSharedPlaylist(
    '歌单',
    [
      {
        bvid: 'BV123',
        cid: 2,
        title: '歌曲',
        author: '作者',
        mid: 7,
        pic: '//example.com/c.jpg',
        duration: '2:03',
      },
    ],
    'token',
    signal,
  );
  assert.deepEqual(calls[0].body.tracks[0].track, {
    unique_key: 'bilibili::BV123::2',
    title: '歌曲',
    artist_name: '作者',
    artist_id: '7',
    cover_url: 'https://example.com/c.jpg',
    duration: 123,
    bilibili_bvid: 'BV123',
    bilibili_cid: '2',
  });
  await leaveShared('p', 'subscriber', 'token', signal);
  await leaveShared('p', 'owner', 'token', signal);
  assert.deepEqual(
    calls.slice(1).map(({ path, method }) => [path, method]),
    [
      ['/playlists/p/members/me', 'DELETE'],
      ['/playlists/p', 'DELETE'],
    ],
  );
});

test('共享歌单重命名与分 P 移除使用原版后端协议', async context => {
  const { renameSharedPlaylist, removeSharedTracks } =
    await import('../src/shared/api.ts');
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    calls.push({
      path: new URL(input).pathname,
      method: options.method,
      auth: options.headers.Authorization,
      body: JSON.parse(options.body),
    });
    return Response.json({
      applied_at: 123,
      playlist: { id: 'p', title: '新标题' },
    });
  });
  const signal = new AbortController().signal;
  await renameSharedPlaylist('p', '新标题', 'token', signal);
  await removeSharedTracks(
    'p',
    [
      { bvid: 'BV123', cid: 2, title: '歌曲', author: '作者' },
      {
        bvid: 'BV124',
        title: '歌曲二',
        author: '作者',
        sharedUniqueKey: 'server-key',
      },
    ],
    'token',
    signal,
    123,
  );
  assert.deepEqual(calls, [
    {
      path: '/playlists/p',
      method: 'PATCH',
      auth: 'Bearer token',
      body: { title: '新标题' },
    },
    {
      path: '/playlists/p/changes',
      method: 'POST',
      auth: 'Bearer token',
      body: {
        changes: [
          {
            op: 'remove',
            track_unique_key: 'bilibili::BV123::2',
            operation_at: 123,
          },
          { op: 'remove', track_unique_key: 'server-key', operation_at: 123 },
        ],
      },
    },
  ]);
  assert.throws(() => removeSharedTracks('p', [], 'token', signal), /请选择/);
});

test('增量同步合并新增、删除和排序变更，保留未变化曲目', async context => {
  const { sharedVideos, getChanges } = await import('../src/shared/api.ts');
  const base = sharedVideos({
    tracks: [
      {
        op: 'upsert',
        sort_key: 'a2',
        track: { unique_key: 'one', title: '一', bilibili_bvid: 'BV1' },
      },
      {
        op: 'upsert',
        sort_key: 'a1',
        track: { unique_key: 'two', title: '二', bilibili_bvid: 'BV2' },
      },
    ],
    metadata: null,
    server_time: 100,
    has_more: false,
  });
  const result = sharedVideos(
    {
      tracks: [
        { op: 'delete', track_unique_key: 'one' },
        {
          op: 'upsert',
          sort_key: 'a3',
          track: { unique_key: 'three', title: '三', bilibili_bvid: 'BV3' },
        },
      ],
      metadata: null,
      server_time: 200,
      has_more: false,
    },
    base,
  );
  assert.deepEqual(
    result.map(track => track.bvid),
    ['BV3', 'BV2'],
  );
  assert.equal(base.length, 2);
  assert.throws(
    () =>
      sharedVideos(
        { tracks: [], metadata: null, server_time: 200, has_more: false },
        [{ bvid: 'BV1', title: '旧', author: '作者' }],
      ),
    /完整同步/,
  );
  context.mock.method(globalThis, 'fetch', async input => {
    assert.equal(new URL(input).searchParams.get('since'), '100');
    return Response.json({
      tracks: [],
      metadata: null,
      server_time: 200,
      has_more: false,
    });
  });
  await getChanges('p', 'token', new AbortController().signal, 100);
});

test('共享歌单新增曲目分配高于原首项的排序键并按协议提交', async context => {
  const { addSharedTracks } = await import('../src/shared/api.ts');
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(new URL(input).pathname, '/playlists/p/changes');
    const changes = JSON.parse(options.body).changes;
    assert.equal(changes.length, 2);
    assert.equal(changes[0].op, 'upsert');
    assert.equal(changes[0].operation_at, 123);
    assert.ok(changes[1].sort_key > changes[0].sort_key);
    assert.ok(changes[0].sort_key > 'a0');
    return Response.json({ applied_at: 124 });
  });
  await addSharedTracks(
    'p',
    [
      { bvid: 'BV1', title: '一', author: '作者' },
      { bvid: 'BV2', title: '二', author: '作者' },
    ],
    'a0',
    'token',
    new AbortController().signal,
    123,
  );
});

test('共享排序根据最新顺序和目标曲目生成边界键并提交', async context => {
  const { planSharedReorder, reorderSharedTrack } =
    await import('../src/shared/api.ts');
  const tracks = [
    {
      bvid: 'BV1',
      title: '一',
      author: 'A',
      sharedUniqueKey: 'one',
      sharedSortKey: 'a2',
    },
    {
      bvid: 'BV2',
      title: '二',
      author: 'B',
      sharedUniqueKey: 'two',
      sharedSortKey: 'a1',
    },
    {
      bvid: 'BV3',
      title: '三',
      author: 'C',
      sharedUniqueKey: 'three',
      sharedSortKey: 'a0',
    },
  ];
  const move = planSharedReorder(tracks, 'three', 'two');
  assert.ok(move.sort_key > 'a1' && move.sort_key < 'a2');
  const first = planSharedReorder(tracks, 'three', 'one');
  assert.ok(first.sort_key > 'a2');
  const last = planSharedReorder(tracks, 'one', 'three');
  assert.ok(last.sort_key < 'a0');
  assert.throws(
    () => planSharedReorder(tracks, 'missing', 'one'),
    /已被其他成员移除/,
  );
  assert.deepEqual(
    tracks.map(track => track.sharedUniqueKey),
    ['one', 'two', 'three'],
  );
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(new URL(input).pathname, '/playlists/p/changes');
    assert.deepEqual(JSON.parse(options.body), {
      changes: [
        {
          op: 'reorder',
          track_unique_key: 'three',
          sort_key: move.sort_key,
          operation_at: 123,
        },
      ],
    });
    return Response.json({ applied_at: 124 });
  });
  await reorderSharedTrack(
    'p',
    'three',
    move.sort_key,
    'token',
    new AbortController().signal,
    123,
  );
});

void test('共享歌单创建和编辑发送描述及封面，包括清空', async context => {
  const { createSharedPlaylist, renameSharedPlaylist } = await import('../src/shared/api.ts');
  const bodies = [];
  context.mock.method(globalThis, 'fetch', async (_input, options) => {
    bodies.push(JSON.parse(options.body));
    return Response.json({ playlist: { id: 'p', title: '标题', updatedAt: 'now' } });
  });
  const signal = new AbortController().signal;
  await createSharedPlaylist('标题', [], 'token', signal, '描述', 'https://example.invalid/cover.png');
  await renameSharedPlaylist('p', '标题', 'token', signal, '', '');
  assert.deepEqual(bodies, [
    { title: '标题', tracks: [], description: '描述', cover_url: 'https://example.invalid/cover.png' },
    { title: '标题', description: '', cover_url: '' },
  ]);
});
