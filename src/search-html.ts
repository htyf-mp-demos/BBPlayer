import he from './vendor/he/he.js';

/** 与原版搜索结果一致，移除高亮标记后解码 HTML 字符引用。 */
export function decodeSearchText(value: string): string {
  return he.decode(value.replace(/<em[^>]*>|<\/em>/gi, ''));
}

/** 视频搜索的原版处理顺序是先解码，再移除高亮标记。 */
export function decodeSearchVideoTitle(value: string): string {
  return he.decode(value).replace(/<em[^>]*>|<\/em>/gi, '');
}
