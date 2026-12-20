import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitCommentMessage } from '../src/comment-media.ts';

test('评论表情按最长标记匹配并保留普通文本', () => {
  const items = splitCommentMessage('你好[笑][笑哭]！', {
    '[笑]': { id: 1, url: 'https://example.com/1.png' },
    '[笑哭]': { id: 2, url: 'https://example.com/2.png' },
  });
  assert.deepEqual(
    items.map(item => item.text),
    ['你好', '[笑]', '[笑哭]', '！'],
  );
  assert.equal(items[2].emote.id, 2);
  assert.equal(splitCommentMessage('普通文本')[0].text, '普通文本');
});
