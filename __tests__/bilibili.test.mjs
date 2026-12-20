import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getAudioUrls, getParts, searchVideos } from '../src/bilibili.ts';

test('匿名会话可签名，过滤课堂结果并解析分 P 和备用音频地址', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    const ok = data => Response.json({ code: 0, data });
    switch (url.pathname) {
      case '/x/web-interface/nav':
        return Response.json({
          code: -101,
          data: {
            wbi_img: {
              img_url:
                'https://example.com/0123456789abcdef0123456789abcdef.png',
              sub_url:
                'https://example.com/fedcba9876543210fedcba9876543210.png',
            },
          },
        });
      case '/x/web-interface/wbi/search/type':
        assert.equal(url.searchParams.get('page'), '1');
        assert.match(url.searchParams.get('w_rid'), /^[0-9a-f]{32}$/);
        return ok({
          numPages: 2,
          result: [
            { type: 'ketang', bvid: '' },
            {
              type: 'video',
              bvid: 'BV1',
              title: '<em class="keyword">音乐 &amp; &#x1F3B5;</em>',
              author: 'UP',
              mid: 12,
              pic: '//example.com/cover.jpg',
              duration: '03:20',
            },
          ],
        });
      case '/x/player/pagelist':
        assert.equal(url.searchParams.get('bvid'), 'BV1');
        return ok([{ cid: 42, page: 1, part: '音乐' }]);
      case '/x/player/wbi/playurl':
        assert.equal(url.searchParams.get('cid'), '42');
        return ok({
          dash: {
            audio: [
              { id: 30216, baseUrl: 'https://example.com/fallback.m4a' },
              {
                id: 30280,
                base_url: 'https://example.com/main.m4a',
                backup_url: [
                  'https://example.com/backup.m4a',
                  'https://example.com/main.m4a',
                ],
              },
            ],
          },
        });
      default:
        throw new Error(`意外路径 ${url.pathname}`);
    }
  });
  const { signal } = new AbortController();
  const result = await searchVideos('音乐', 1, signal);
  assert.equal(result.hasMore, true);
  assert.equal(result.videos[0].pic, '//example.com/cover.jpg');
  assert.equal(result.videos[0].duration, '03:20');
  assert.equal(result.videos[0].mid, 12);
  assert.deepEqual(
    result.videos.map(item => item.title),
    ['音乐 & 🎵'],
  );
  const parts = await getParts(result.videos[0].bvid, signal);
  assert.deepEqual(await getAudioUrls('BV1', parts[0].cid, signal), [
    'https://example.com/main.m4a',
    'https://example.com/backup.m4a',
  ]);
});

void test('分 P 接口拒绝重复 CID、页码缺失和损坏字段', async context => {
  let data = [{ cid: 1, page: 1, part: '一' }, { cid: 2, page: 2, part: '二' }];
  context.mock.method(globalThis, 'fetch', async () => Response.json({ code: 0, data }));
  const signal = new AbortController().signal;
  assert.equal((await getParts('BV1', signal)).length, 2);
  for (const bad of [
    [{ cid: 1, page: 1, part: '一' }, { cid: 1, page: 2, part: '二' }],
    [{ cid: 1, page: 1, part: '一' }, { cid: 2, page: 3, part: '三' }],
    [{ cid: 0, page: 1, part: '一' }],
    [{ cid: 1, page: 1, part: null }],
  ]) {
    data = bad;
    await assert.rejects(getParts('BV1', signal), /分 P 数据不完整/);
  }
});

test('UP 主搜索和投稿分页保留接口参数与分页状态', async context => {
  const { searchUsers, getUploaderVideos } = await import('../src/bilibili.ts');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname === '/x/web-interface/wbi/search/type') {
      assert.equal(url.searchParams.get('search_type'), 'bili_user');
      return Response.json({
        code: 0,
        data: { result: [{ mid: 12, uname: '<em>UP &amp; A</em>', usign: '&lt;音乐&gt; &#39;好听&#39;', fans: 2, videos: 31 }] },
      });
    }
    assert.equal(url.pathname, '/x/space/wbi/arc/search');
    assert.equal(url.searchParams.get('mid'), '12');
    assert.equal(url.searchParams.get('keyword'), '歌曲');
    assert.equal(url.searchParams.get('pn'), '1');
    return Response.json({
      code: 0,
      data: {
        list: {
          vlist: [
            {
              bvid: 'BV1',
              title: '歌',
              author: 'UP',
              pic: 'https://example.com/a.jpg',
              length: '02:35',
            },
          ],
        },
        page: { count: 31, ps: 30, pn: 1 },
      },
    });
  });
  const { signal } = new AbortController();
  const user = (await searchUsers('UP', signal))[0];
  assert.equal(user.mid, 12);
  assert.equal(user.uname, 'UP & A');
  assert.equal(user.usign, "<音乐> '好听'");
  const result = await getUploaderVideos(12, '歌曲', 1, signal);
  assert.equal(result.hasMore, true);
  assert.equal(result.videos[0].bvid, 'BV1');
  assert.equal(result.videos[0].duration, '02:35');
  assert.equal(result.videos[0].pic, 'https://example.com/a.jpg');
  assert.equal(result.count, 31);
});

test('评论和回复使用原视频 AV 号及分页参数', async context => {
  const { bvToAv, getComments, getCommentReplies } =
    await import('../src/bilibili.ts');
  assert.equal(bvToAv('BV17x411w7KC'), 170001);
  assert.throws(() => bvToAv('invalid'));
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    assert.equal(url.searchParams.get('oid'), '170001');
    if (url.pathname.endsWith('/main')) {
      assert.equal(url.searchParams.get('next'), '42');
      return Response.json({
        code: 0,
        data: { replies: [], cursor: { next: 43, is_end: false } },
      });
    }
    assert.equal(url.searchParams.get('root'), '123');
    assert.equal(url.searchParams.get('pn'), '2');
    return Response.json({
      code: 0,
      data: {
        root: { rpid: 123 },
        replies: [],
        page: { num: 2, size: 20, count: 30 },
      },
    });
  });
  const { signal } = new AbortController();
  assert.equal((await getComments('BV17x411w7KC', 42, signal)).cursor.next, 43);
  assert.equal(
    (await getCommentReplies('BV17x411w7KC', 123, 2, signal)).page.count,
    30,
  );
});

test('账号和收藏夹请求携带登录态并保留分页与失效项目', async context => {
  const { setApiCookie, getAccount, getFavoriteFolders, getFavoritePage } =
    await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test');
  context.after(() => setApiCookie(''));
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(options.headers.Cookie, 'SESSDATA=test');
    const url = new URL(input);
    if (url.pathname.endsWith('/nav'))
      return Response.json({
        code: 0,
        data: { isLogin: true, mid: 7, uname: '用户' },
      });
    if (url.pathname.endsWith('/list-all')) {
      assert.equal(url.searchParams.get('up_mid'), '7');
      return Response.json({
        code: 0,
        data: { list: [{ id: 10, title: '收藏', media_count: 1 }] },
      });
    }
    assert.equal(url.searchParams.get('media_id'), '10');
    assert.equal(url.searchParams.get('pn'), '2');
    return Response.json({
      code: 0,
      data: {
        medias: [{ id: 1, title: '失效', attr: 9, type: 2, bvid: '' }],
        has_more: false,
      },
    });
  });
  const { signal } = new AbortController();
  assert.equal((await getAccount(signal)).mid, 7);
  assert.equal((await getFavoriteFolders(7, signal))[0].id, 10);
  assert.equal((await getFavoritePage(10, 2, signal)).medias[0].attr, 9);
});

test('收藏操作携带 CSRF，失败时保留服务端错误', async context => {
  const {
    setApiCookie,
    createFavoriteFolder,
    removeFavoriteVideo,
    removeFavoriteVideos,
    addFavoriteVideo,
  } = await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test; bili_jct=token');
  context.after(() => setApiCookie(''));
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    const body = new URLSearchParams(options.body);
    assert.equal(options.method, 'POST');
    assert.equal(body.get('csrf'), 'token');
    calls.push({ path: url.pathname, body });
    return Response.json({
      code: url.pathname.endsWith('/deal') ? -400 : 0,
      message: '操作失败',
    });
  });
  await createFavoriteFolder('音乐');
  await removeFavoriteVideo(10, 'BV17x411w7KC');
  await assert.rejects(addFavoriteVideo(10, 'BV17x411w7KC'), /操作失败/);
  await removeFavoriteVideos(10, ['BV17x411w7KC', 'BV17x411w7KC']);
  assert.throws(() => removeFavoriteVideos(10, []), /批次无效/);
  assert.equal(calls[0].body.get('title'), '音乐');
  assert.equal(calls[1].body.get('resources'), '170001:2');
  assert.equal(calls[2].body.get('add_media_ids'), '10');
  assert.equal(calls[3].body.get('resources'), '170001:2,170001:2');
});

test('按视频读取收藏状态并发送取消收藏请求', async context => {
  const { setApiCookie, getVideoFavoriteFolders, uncollectFavoriteVideo } =
    await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test; bili_jct=token');
  context.after(() => setApiCookie(''));
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (options.method === 'POST') {
      const body = new URLSearchParams(options.body);
      assert.equal(body.get('rid'), '170001');
      assert.equal(body.get('add_media_ids'), '');
      assert.equal(body.get('del_media_ids'), '12');
      return Response.json({ code: 0, data: {} });
    }
    assert.equal(url.searchParams.get('up_mid'), '7');
    assert.equal(url.searchParams.get('rid'), '170001');
    assert.equal(url.searchParams.get('type'), '2');
    return Response.json({
      code: 0,
      data: { list: [{ id: 12, title: '收藏', fav_state: 1 }] },
    });
  });
  const { signal } = new AbortController();
  assert.equal(
    (await getVideoFavoriteFolders(7, 'BV17x411w7KC', signal))[0].fav_state,
    1,
  );
  await uncollectFavoriteVideo(12, 'BV17x411w7KC');
});

test('一次提交多个收藏夹的添加和移除', async context => {
  const { setApiCookie, updateVideoFavoriteFolders } = await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test; bili_jct=token');
  context.after(() => setApiCookie(''));
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(new URL(input).pathname, '/x/v3/fav/resource/deal');
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('rid'), '170001');
    assert.equal(body.get('add_media_ids'), '11,12');
    assert.equal(body.get('del_media_ids'), '13,14');
    assert.equal(body.get('csrf'), 'token');
    return Response.json({ code: 0, data: {} });
  });
  await updateVideoFavoriteFolders('BV17x411w7KC', [11, 12], [13, 14]);
});

test('稍后再看读取及删除操作使用原版接口参数', async context => {
  const { setApiCookie, getToView, deleteToView, clearToView } =
    await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test; bili_jct=token');
  context.after(() => setApiCookie(''));
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (!options.method)
      return Response.json({
        code: 0,
        data: { count: 1, list: [{ aid: 1, bvid: 'BV1' }] },
      });
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('csrf'), 'token');
    calls.push({ path: url.pathname, body });
    return Response.json({ code: 0 });
  });
  const { signal } = new AbortController();
  assert.equal((await getToView(signal)).count, 1);
  await deleteToView(1);
  await deleteToView('viewed');
  await clearToView();
  assert.equal(calls[0].body.get('aid'), '1');
  assert.equal(calls[1].body.get('viewed'), 'true');
  assert.equal(calls[2].path, '/x/v2/history/toview/clear');
});

test('关注列表分页、搜索和关系变更遵循接口约定', async context => {
  const { setApiCookie, getFollowings, getUserRelation, setUserFollowing } =
    await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test; bili_jct=token');
  context.after(() => setApiCookie(''));
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (options.method === 'POST') {
      const body = new URLSearchParams(options.body);
      assert.equal(body.get('fid'), '42');
      assert.equal(body.get('act'), '2');
      assert.equal(body.get('csrf'), 'token');
      return Response.json({ code: 0 });
    }
    if (url.pathname === '/x/relation')
      return Response.json({ code: 0, data: { mid: 42, attribute: 2 } });
    assert.equal(url.searchParams.get('vmid'), '7');
    assert.equal(url.searchParams.get('pn'), '2');
    assert.equal(url.searchParams.get('name'), '音乐');
    return Response.json({ code: 0, data: { list: [], total: 0 } });
  });
  const { signal } = new AbortController();
  assert.equal((await getUserRelation(42, signal)).attribute, 2);
  await getFollowings(7, 2, '音乐', signal);
  await setUserFollowing(42, false);
});

test('关注分组支持空数据和按每页 20 项获取成员', async context => {
  const { getFollowingGroups, getFollowingGroupMembers } =
    await import('../src/bilibili.ts');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname.endsWith('/tags'))
      return Response.json({ code: 0, data: null });
    assert.equal(url.searchParams.get('tagid'), '3');
    assert.equal(url.searchParams.get('pn'), '2');
    assert.equal(url.searchParams.get('ps'), '20');
    return Response.json({ code: 0, data: [{ mid: 42, uname: 'UP' }] });
  });
  const { signal } = new AbortController();
  assert.deepEqual(await getFollowingGroups(signal), []);
  assert.equal((await getFollowingGroupMembers(3, 2, signal))[0].mid, 42);
});

test('评论点赞与取消使用 AV 号、评论号和 CSRF', async context => {
  const { setApiCookie, likeComment } = await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test; bili_jct=token');
  context.after(() => setApiCookie(''));
  const actions = [];
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(new URL(input).pathname, '/x/v2/reply/action');
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('oid'), '170001');
    assert.equal(body.get('rpid'), '42');
    assert.equal(body.get('csrf'), 'token');
    actions.push(body.get('action'));
    return Response.json({ code: 0 });
  });
  await likeComment('BV17x411w7KC', 42, 1);
  await likeComment('BV17x411w7KC', 42, 0);
  assert.deepEqual(actions, ['1', '0']);
});

test('UP 主空间资料请求包含用户编号与 WBI 签名', async context => {
  const { setApiCookie, getUploaderInfo } = await import('../src/bilibili.ts');
  setApiCookie('');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname.endsWith('/nav')) {
      return Response.json({
        code: -101,
        data: {
          wbi_img: {
            img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png',
            sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png',
          },
        },
      });
    }
    assert.equal(url.pathname, '/x/space/wbi/acc/info');
    assert.equal(url.searchParams.get('mid'), '42');
    assert.match(url.searchParams.get('w_rid'), /^[0-9a-f]{32}$/);
    return Response.json({
      code: 0,
      data: { mid: 42, name: 'UP', face: '', sign: '签名' },
    });
  });
  const { signal } = new AbortController();
  assert.equal((await getUploaderInfo(42, signal)).sign, '签名');
});

test('合集与系列使用各自接口及分页参数', async context => {
  const { getCollection, getSeriesInfo, getSeriesPage } =
    await import('../src/bilibili.ts');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname.endsWith('/season/list')) {
      assert.equal(url.searchParams.get('season_id'), '34');
      assert.equal(url.searchParams.get('pn'), '2');
      return Response.json({
        code: 0,
        data: { info: { title: '合集' }, medias: [] },
      });
    }
    if (url.pathname.endsWith('/series/series'))
      return Response.json({
        code: 0,
        data: { meta: { name: '系列', mid: 12, total: 21 } },
      });
    assert.equal(url.searchParams.get('mid'), '12');
    assert.equal(url.searchParams.get('pn'), '2');
    return Response.json({
      code: 0,
      data: { archives: [], page: { total: 21 } },
    });
  });
  const { signal } = new AbortController();
  assert.equal((await getCollection(34, signal, 2)).info.title, '合集');
  assert.equal((await getSeriesInfo(34, signal)).mid, 12);
  assert.equal((await getSeriesPage(34, 12, 2, signal)).page.total, 21);
});

test('收藏夹全量队列按页读取并过滤失效和非视频条目', async context => {
  const { getFavoriteQueue } = await import('../src/bilibili.ts');
  context.mock.method(globalThis, 'fetch', async input => {
    const page = Number(new URL(input).searchParams.get('pn'));
    const items =
      page === 1
        ? [
            {
              id: 1,
              bvid: 'BV1',
              title: '一',
              type: 2,
              attr: 0,
              page: 1,
              upper: { name: 'UP' },
            },
            { id: 2, bvid: 'BV2', title: '失效', type: 2, attr: 9 },
          ]
        : [
            { id: 1, bvid: 'BV1', title: '重复', type: 2, attr: 0 },
            { id: 3, bvid: 'BV3', title: '二', type: 2, attr: 0 },
          ];
    return Response.json({
      code: 0,
      data: { medias: items, has_more: page === 1 },
    });
  });
  const { signal } = new AbortController();
  assert.deepEqual(
    (await getFavoriteQueue(10, signal)).map(item => item.bvid),
    ['BV1', 'BV3'],
  );
  const synced = await getFavoriteQueue(10, signal, true);
  assert.equal(synced[0].pageCount, 1);
  assert.deepEqual(synced.map(item => item.bvid), ['BV1', 'BV2', 'BV3']);
  assert.equal(synced[1].unavailable, true);
});

test('收藏夹空数据仅在明确为空时接受，缺页和数量不足时拒绝同步', async context => {
  const { getFavoriteQueue } = await import('../src/bilibili.ts');
  let pages = [];
  context.mock.method(globalThis, 'fetch', async input => {
    const page = Number(new URL(input).searchParams.get('pn'));
    return Response.json({ code: 0, data: pages[page - 1] });
  });
  const { signal } = new AbortController();
  pages = [{ info: { media_count: 0 }, medias: null, has_more: false }];
  assert.deepEqual(await getFavoriteQueue(10, signal), []);
  pages = [{ info: { media_count: 2 }, medias: null, has_more: false }];
  await assert.rejects(getFavoriteQueue(10, signal), /未完整返回/);
  pages = [{ medias: [{ id: 1, type: 2, bvid: 'BV1', title: '一' }], has_more: false }];
  await assert.rejects(getFavoriteQueue(10, signal, true), /无效视频数据/);
  pages = [{ medias: [{ id: 1, type: 2, bvid: 'BV1', attr: 0 }], has_more: false }];
  await assert.rejects(getFavoriteQueue(10, signal, true), /无效视频数据/);
  pages = [{ medias: null, has_more: false }];
  await assert.rejects(getFavoriteQueue(10, signal), /未完整返回/);
  pages = [{ info: { media_count: 2 }, medias: [{ id: 1, type: 2, attr: 0, bvid: 'BV1', title: '一' }], has_more: false }];
  await assert.rejects(getFavoriteQueue(10, signal), /未完整返回/);
  pages = [
    { medias: [{ id: 1, type: 2, attr: 0, bvid: 'BV1', title: '一' }], has_more: true },
    { medias: null, has_more: false },
  ];
  await assert.rejects(getFavoriteQueue(10, signal), /未完整返回/);
  pages = [{ medias: [] }];
  await assert.rejects(getFavoriteQueue(10, signal), /未完整返回/);
  pages = [{ has_more: false }];
  await assert.rejects(getFavoriteQueue(10, signal), /未完整返回/);
  pages = [
    { info: { media_count: 2 }, medias: [{ id: 1, type: 2, attr: 0, bvid: 'BV1', title: '一' }], has_more: true },
    { medias: [{ id: 1, type: 2, attr: 0, bvid: 'BV1', title: '一' }], has_more: false },
  ];
  await assert.rejects(getFavoriteQueue(10, signal), /未完整返回/);
});

test('B 站播放历史上报视频、分 P 及秒数', async context => {
  const { setApiCookie, reportPlaybackHistory } =
    await import('../src/bilibili.ts');
  setApiCookie('SESSDATA=test; bili_jct=token');
  context.after(() => setApiCookie(''));
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    assert.equal(new URL(input).pathname, '/x/v2/history/report');
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('aid'), '170001');
    assert.equal(body.get('cid'), '42');
    assert.equal(body.get('progress'), '17');
    assert.equal(body.get('csrf'), 'token');
    return Response.json({ code: 0 });
  });
  await reportPlaybackHistory('BV17x411w7KC', 42, 17.9);
});

test('音质偏好选取对应音轨', async context => {
  const { setApiCookie, getAudioUrls } = await import('../src/bilibili.ts');
  setApiCookie('');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname.endsWith('/nav'))
      return Response.json({
        code: -101,
        data: {
          wbi_img: {
            img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png',
            sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png',
          },
        },
      });
    assert.equal(url.searchParams.get('qlt'), '30216');
    return Response.json({
      code: 0,
      data: {
        dash: {
          audio: [
            { id: 30280, baseUrl: 'https://example.com/high' },
            { id: 30216, baseUrl: 'https://example.com/low' },
          ],
        },
      },
    });
  });
  const { signal } = new AbortController();
  assert.deepEqual(await getAudioUrls('BV1', 42, signal, 30216), [
    'https://example.com/low',
  ]);
});

test('指定音质不存在时选择不高于请求音质的最近音轨', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.pathname.endsWith('/nav'))
      return Response.json({
        code: -101,
        data: {
          wbi_img: {
            img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png',
            sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png',
          },
        },
      });
    return Response.json({
      code: 0,
      data: {
        dash: {
          audio: [
            { id: 30216, baseUrl: 'https://example.com/low' },
            { id: 30232, baseUrl: 'https://example.com/standard' },
          ],
        },
      },
    });
  });
  const { signal } = new AbortController();
  assert.deepEqual(await getAudioUrls('BV1', 42, signal, 30280), [
    'https://example.com/standard',
  ]);
});

void test('没有 DASH 音轨时播放请求回退到单段渐进式 MP4', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    if (url.searchParams.get('fnval') === '4048') return Response.json({ code: 0, data: { dash: { audio: [] } } });

    assert.equal(url.searchParams.get('fnval'), '1');
    assert.equal(url.searchParams.get('platform'), 'html5');

    return Response.json({ code: 0, data: { durl: [{ url: 'https://example.com/movie.mp4', backup_url: ['https://example.com/backup.mp4'] }] } });
  });

  assert.deepEqual(await getAudioUrls('BV1', 42, new AbortController().signal, 30280, 'auto', true), [
    'https://example.com/movie.mp4', 'https://example.com/backup.mp4',
  ]);
});

void test('DASH 请求报错时尝试渐进式 MP4，取消时不再发请求', async context => {
  const controller = new AbortController();
  const calls = [];

  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    const fnval = url.searchParams.get('fnval');
    calls.push(fnval);

    if (fnval === '4048') return Response.json({ code: -400, message: 'DASH 请求失败' });

    return Response.json({ code: 0, data: { durl: [{ url: 'https://example.invalid/audio.mp4' }] } });
  });

  assert.deepEqual(await getAudioUrls('BV1', 42, controller.signal, 30280, 'auto', true), ['https://example.invalid/audio.mp4']);
  assert.deepEqual(calls, ['4048', '1']);
  calls.length = 0;
  await assert.rejects(getAudioUrls('BV1', 42, controller.signal, 30280, 'auto', false), /DASH 请求失败/);
  assert.deepEqual(calls, ['4048']);
  controller.abort();
  calls.length = 0;
  await assert.rejects(getAudioUrls('BV1', 42, controller.signal, 30280, 'auto', true));
  assert.ok(!calls.includes('1'));
});

void test('DASH 请求无响应时取消该请求并回退到 MP4', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  let notifyDashStarted;
  let dashSignal;
  const dashStarted = new Promise(resolve => { notifyDashStarted = resolve; });

  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    if (url.searchParams.get('fnval') === '4048') {
      dashSignal = options.signal;
      notifyDashStarted();

      return new Promise(() => {});
    }

    return Response.json({ code: 0, data: { durl: [{ url: 'https://example.invalid/audio.mp4' }] } });
  });

  const result = getAudioUrls('BV1', 42, new AbortController().signal, 30280, 'auto', true);
  await dashStarted;
  context.mock.timers.tick(15000);
  assert.deepEqual(await result, ['https://example.invalid/audio.mp4']);
  assert.equal(dashSignal.aborted, true);
});

void test('播放接口提供有效响度，取消或缺少响度时不写入', async context => {
  const values = [];
  const controller = new AbortController();
  let volume = { measured_i: -8 };

  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    return Response.json({ code: 0, data: { volume, dash: { audio: [{ id: 30280, baseUrl: 'https://example.invalid/audio' }] } } });
  });

  await getAudioUrls('BV1', 42, controller.signal, 30280, 'auto', true, value => values.push(value));
  assert.deepEqual(values, [-8]);
  volume = {};
  await getAudioUrls('BV1', 42, controller.signal, 30280, 'auto', true, value => values.push(value));
  controller.abort();
  await assert.rejects(getAudioUrls('BV1', 42, controller.signal, 30280, 'auto', true, value => values.push(value)));
  assert.deepEqual(values, [-8]);
});

void test('DASH 无可用地址时优先复用同一响应的单段地址', async context => {
  let playRequests = 0;
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });
    playRequests++;
    assert.equal(url.searchParams.get('fnval'), '4048');

    return Response.json({ code: 0, data: { dash: { audio: [{ id: 30280, baseUrl: 'https://' }] }, durl: [{ url: 'https://example.com/existing.mp4', backup_url: ['https://example.com/backup.mp4'] }] } });
  });

  assert.deepEqual(await getAudioUrls('BV1', 42, new AbortController().signal, 30280, 'auto', true), ['https://example.com/existing.mp4', 'https://example.com/backup.mp4']);
  assert.equal(playRequests, 1);
});

void test('音频地址无效时保留同组备用地址并兼容协议相对地址', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    if (url.searchParams.get('fnval') === '4048') return Response.json({ code: 0, data: { dash: { audio: [{ id: 30280, baseUrl: 'https://', backupUrl: ['//example.com/a?Token=Case%2FValue', 'http://example.com/insecure', 'https://example.com/b'] }] } } });

    return Response.json({ code: 0, data: { durl: [{ url: 'https://', backup_url: ['//example.com/p?Token=Case%2FValue'] }] } });
  });

  const signal = new AbortController().signal;
  assert.deepEqual(await getAudioUrls('BV1', 42, signal, 30280, 'auto', true), ['https://example.com/a?Token=Case%2FValue', 'https://example.com/b']);
  const { getProgressiveAudioUrls } = await import('../src/bilibili.ts');
  assert.deepEqual(await getProgressiveAudioUrls('BV1', 42, signal), ['https://example.com/p?Token=Case%2FValue']);
});

void test('宿主 URL 实现接受空主机时仍跳过无效主地址', async context => {
  const OriginalURL = globalThis.URL;

  class PermissiveURL extends OriginalURL {
    constructor(input, base) {
      super(input === 'https://' ? 'https://placeholder.invalid/' : input, base);
      this.emptyHost = input === 'https://';
    }
    get hostname() { return this.emptyHost ? '' : super.hostname; }
  }

  globalThis.URL = PermissiveURL;
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new OriginalURL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    return Response.json({ code: 0, data: { dash: { audio: [{ id: 30280, baseUrl: 'https://', backupUrl: ['https://example.com/backup'] }] } } });
  });

  try {
    assert.deepEqual(await getAudioUrls('BV1', 42, new AbortController().signal, 30280, 'auto', true), ['https://example.com/backup']);
  } finally {
    globalThis.URL = OriginalURL;
  }
});

void test('备用字段异常和空别名不会遮住其他有效音轨地址', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    return Response.json({ code: 0, data: { dash: { audio: [{ id: 30280, baseUrl: '', base_url: 'https://example.com/base', backupUrl: {}, backup_url: ['https://example.com/backup', null] }] } } });
  });

  assert.deepEqual(await getAudioUrls('BV1', 42, new AbortController().signal, 30280, 'auto', true), ['https://example.com/base', 'https://example.com/backup']);
});

void test('渐进式 MP4 多段内容不会误当成完整歌曲播放', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    if (url.searchParams.get('fnval') === '4048') return Response.json({ code: 0, data: { dash: { audio: [] } } });

    return Response.json({ code: 0, data: { durl: [{ url: 'https://example.com/one.mp4' }, { url: 'https://example.com/two.mp4' }] } });
  });

  await assert.rejects(getAudioUrls('BV1', 42, new AbortController().signal, 30280, 'auto', true), /没有可播放/);
});

void test('播放回退先试镜像，再试同码率其他音轨和低码率', async context => {
  const { setApiCookie } = await import('../src/bilibili.ts');

  setApiCookie('');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    return Response.json({ code: 0, data: { dash: { audio: [
      { id: 30216, baseUrl: 'https://example.com/low' },
      { id: 30232, baseUrl: 'https://example.com/standard', backupUrl: ['https://example.com/standard-backup'] },
      { id: 30232, baseUrl: 'https://example.com/alternate' },
    ] } } });
  });

  let candidates;
  assert.deepEqual(await getAudioUrls('BV1', 42, new AbortController().signal, 30232, 'auto', true, undefined, value => { candidates = value; }), [
    'https://example.com/standard', 'https://example.com/standard-backup', 'https://example.com/alternate', 'https://example.com/low',
  ]);
  assert.deepEqual(candidates.map(item => item.quality), [30232, 30232, 30232, 30216]);
  assert.deepEqual(candidates.map(item => item.url), ['https://example.com/standard', 'https://example.com/standard-backup', 'https://example.com/alternate', 'https://example.com/low']);
});

void test('首条杜比音轨地址无效时仍可使用另一条杜比音轨', async context => {
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);

    if (url.pathname.endsWith('/nav')) return Response.json({ code: -101, data: { wbi_img: { img_url: 'https://example.com/0123456789abcdef0123456789abcdef.png', sub_url: 'https://example.com/fedcba9876543210fedcba9876543210.png' } } });

    return Response.json({ code: 0, data: { dash: { dolby: { audio: [
      { id: 30250, baseUrl: '' },
      { id: 30250, baseUrl: 'https://example.invalid/dolby', backupUrl: ['https://example.invalid/backup'] },
    ] } } } });
  });

  assert.deepEqual(await getAudioUrls('BV1', 42, new AbortController().signal, 30250, 'auto', true), ['https://example.invalid/dolby', 'https://example.invalid/backup']);
});

test('追更合集按原版参数分页并保留追更类型与失效状态', async context => {
  const { getFollowedCollections } = await import('../src/bilibili.ts');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    assert.equal(url.pathname, '/x/v3/fav/folder/collected/list');
    assert.equal(url.searchParams.get('up_mid'), '123');
    assert.equal(url.searchParams.get('pn'), '2');
    assert.equal(url.searchParams.get('ps'), '20');
    assert.equal(url.searchParams.get('platform'), 'web');
    return Response.json({
      code: 0,
      data: {
        list: [{ id: 1, title: '追更', attr: 1, state: 1, media_count: 3 }],
        count: 21,
        has_more: false,
      },
    });
  });
  const result = await getFollowedCollections(
    123,
    2,
    new AbortController().signal,
  );
  assert.equal(result.count, 21);
  assert.equal(result.hasMore, false);
  assert.equal(result.list[0].attr, 1);
  assert.equal(result.list[0].state, 1);
});

test('收藏夹内容搜索按范围传递关键字并保留分页', async context => {
  const { searchFavoriteItems } = await import('../src/bilibili.ts');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    assert.equal(url.pathname, '/x/v3/fav/resource/list');
    assert.equal(url.searchParams.get('media_id'), '42');
    assert.equal(url.searchParams.get('pn'), '2');
    assert.equal(url.searchParams.get('ps'), '40');
    assert.equal(url.searchParams.get('keyword'), '夜 曲');
    assert.equal(url.searchParams.get('type'), '1');
    return Response.json({
      code: 0,
      data: {
        medias: [{ id: 8, bvid: 'BV8', title: '夜曲', type: 2, attr: 0 }],
        has_more: true,
      },
    });
  });
  const result = await searchFavoriteItems(
    42,
    '夜 曲',
    'all',
    2,
    new AbortController().signal,
  );
  assert.equal(result.medias[0].bvid, 'BV8');
  assert.equal(result.has_more, true);
});

test('在单个收藏夹搜索时使用当前收藏夹范围', async context => {
  const { searchFavoriteItems } = await import('../src/bilibili.ts');
  context.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    assert.equal(url.searchParams.get('media_id'), '7');
    assert.equal(url.searchParams.get('type'), '0');
    assert.equal(url.searchParams.get('keyword'), '歌');
    return Response.json({ code: 0, data: { medias: [], has_more: false } });
  });
  const result = await searchFavoriteItems(
    7,
    '歌',
    'this',
    1,
    new AbortController().signal,
  );
  assert.equal(result.has_more, false);
});
