import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acknowledgeAddition, applyPendingTracks, moveRelative } from '../src/shared/pending-tracks.ts';
import { sharedTrackKey } from '../src/shared/pending-removal.ts';
import { planSharedReorderRelative } from '../src/shared/api.ts';

void test('离线添加和移除按操作顺序合并，并按账号隔离', () => {
  const track = { bvid: 'BV1', title: '歌曲', author: '作者' };
  const add = { id: 'a', accountId: 'u', shareId: 's', operationAt: 10, tracks: [track] };
  const remove = { id: 'r', accountId: 'u', shareId: 's', operationAt: 11, tracks: [track] };
  const addAgain = { ...add, id: 'b', operationAt: 12 };

  const playlists = [
    { shareAccountId: 'u', shareId: 's', tracks: [] },
    { shareAccountId: 'other', shareId: 's', tracks: [] },
  ];

  assert.deepEqual(applyPendingTracks(playlists, [add], [remove])[0].tracks, []);
  assert.deepEqual(applyPendingTracks(playlists, [add, addAgain], [remove])[0].tracks, [track]);
  assert.deepEqual(applyPendingTracks(playlists, [add, addAgain], [remove])[1].tracks, []);
  assert.deepEqual(acknowledgeAddition([add, addAgain], add), [addAgain]);
});

void test('添加、移除和排序的三步组合在恢复时保持操作顺序且可重复应用', () => {
  const tracks = ['A', 'B', 'C'].map(bvid => ({ bvid, title: bvid, author: 'A' }));
  const choices = tracks.flatMap(track => [
    { kind: 'add', tracks: [track] },
    { kind: 'remove', tracks: [track] },
    ...tracks.filter(other => other !== track).flatMap(other => ['before', 'after'].map(placement => ({ kind: 'reorder', sourceKey: sharedTrackKey(track), targetKey: sharedTrackKey(other), placement }))),
  ]);
  const base = { shareAccountId: 'u', shareId: 's', tracks };
  for (const first of choices) for (const second of choices) for (const third of choices) {
    let expected = tracks;
    const additions = [], removals = [], reorders = [];
    [first, second, third].forEach((operation, index) => {
      const item = { ...operation, id: String(index), accountId: 'u', shareId: 's', operationAt: index + 1 };
      if (operation.kind === 'reorder') {
        expected = moveRelative(expected, operation.sourceKey, operation.targetKey, operation.placement);
        reorders.push({ ...item, orderedKeys: expected.map(sharedTrackKey) });
      } else {
        const keys = new Set(operation.tracks.map(sharedTrackKey));
        expected = operation.kind === 'add' ? [...operation.tracks, ...expected.filter(track => !keys.has(sharedTrackKey(track)))] : expected.filter(track => !keys.has(sharedTrackKey(track)));
        (operation.kind === 'add' ? additions : removals).push(item);
      }
    });
    const once = applyPendingTracks([base], additions, removals, reorders);
    const twice = applyPendingTracks(once, additions, removals, reorders);
    assert.deepEqual(once[0].tracks.map(sharedTrackKey), expected.map(sharedTrackKey));
    assert.deepEqual(twice[0].tracks.map(sharedTrackKey), once[0].tracks.map(sharedTrackKey));
  }
});

void test('离线排序保留目标前后意图，并与服务端排序键一致', () => {
  const tracks = ['one', 'two', 'three'].map((key, index) => ({
    bvid: `BV${index}`, title: key, author: 'A', sharedUniqueKey: key, sharedSortKey: `a${2 - index}`,
  }));

  for (const source of tracks) for (const target of tracks) for (const placement of ['before', 'after']) {
    if (source === target) continue;
    const expected = moveRelative(tracks, source.sharedUniqueKey, target.sharedUniqueKey, placement);
    const plan = planSharedReorderRelative(tracks, source.sharedUniqueKey, target.sharedUniqueKey, placement);

    const actual = tracks.map(track => track === source && plan ? { ...track, sharedSortKey: plan.sort_key } : track)
      .sort((a, b) => a.sharedSortKey === b.sharedSortKey ? 0 : a.sharedSortKey > b.sharedSortKey ? -1 : 1);

    assert.deepEqual(actual.map(track => track.sharedUniqueKey), expected.map(track => track.sharedUniqueKey));
  }

  assert.equal(planSharedReorderRelative(tracks, 'missing', 'one', 'after'), null);
  const pending = [{ id: 'r', accountId: 'u', shareId: 's', operationAt: 3, sourceKey: 'one', targetKey: 'three', placement: 'after', orderedKeys: ['two', 'three', 'one'] }];
  assert.deepEqual(applyPendingTracks([{ shareAccountId: 'u', shareId: 's', tracks }], [], [], pending)[0].tracks.map(track => track.sharedUniqueKey), ['two', 'three', 'one']);
  const once = applyPendingTracks([{ shareAccountId: 'u', shareId: 's', tracks }], [], [], pending);
  assert.deepEqual(applyPendingTracks(once, [], [], pending), once);
  const added = { id: 'a', accountId: 'u', shareId: 's', operationAt: 4, tracks: [{ bvid: 'BV4', title: '新', author: 'A' }] };
  const withLaterAddition = applyPendingTracks(once, [added], [], pending);
  assert.deepEqual(applyPendingTracks(withLaterAddition, [added], [], pending), withLaterAddition);
});
