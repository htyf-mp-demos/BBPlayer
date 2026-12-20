/** 将粘贴的 Cookie 整理为请求头；拒绝换行等可能破坏请求头的字符。 */
export function normalizeCookie(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/[\r\n\x00-\x1f\x7f]/.test(trimmed))
    throw new Error('Cookie 不能包含换行或控制字符');
  const pairs = trimmed
    .split(';')
    .map(part => part.trim())
    .filter(Boolean);
  if (!pairs.length) throw new Error('Cookie 格式无效');
  const result = new Map<string, string>();
  for (const pair of pairs) {
    const index = pair.indexOf('=');
    if (index <= 0) throw new Error('Cookie 格式无效，请使用名称=值格式');
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || /[\s,;]/.test(value))
      throw new Error('Cookie 包含无效字符');
    if (!result.has(name)) result.set(name, value);
  }
  return [...result].map(([name, value]) => `${name}=${value}`).join('; ');
}
