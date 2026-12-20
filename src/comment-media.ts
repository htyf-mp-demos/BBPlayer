export interface CommentEmote {
  id: number;
  url: string;
  meta?: { size?: number };
}

/** 依据最长表情标记优先切分评论文本，保留无法加载的原始标记。 */
export function splitCommentMessage(
  message: string,
  emotes: Record<string, CommentEmote> = {},
): { text: string; emote?: CommentEmote }[] {
  const keys = Object.keys(emotes).sort((a, b) => b.length - a.length);
  if (!keys.length) return [{ text: message }];
  const pattern = new RegExp(
    `(${keys.map(key => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'g',
  );
  return message
    .split(pattern)
    .filter(Boolean)
    .map(text => ({
      text,
      emote: emotes[text]?.url ? emotes[text] : undefined,
    }));
}
