const alphabet = 'FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf';

/** 沿用原版 AV/BV 转换规则。 */
export function avToBv(aid: bigint): string {
  if (aid <= 0n || aid >= 2251799813685248n) throw new Error('AV 号无效');
  let value = (aid | 2251799813685248n) ^ 23442827791579n;
  const result = Array.from('BV1000000000');
  for (let index = 11; index >= 3; index--) {
    result[index] = alphabet[Number(value % 58n)];
    value /= 58n;
  }
  [result[3], result[9]] = [result[9], result[3]];
  [result[4], result[7]] = [result[7], result[4]];
  return result.join('');
}

/** 从输入或解析后的链接提取 BV/AV 视频编号。 */
export function videoIdFromText(text: string): string | null {
  const bv = /(?<![A-Za-z0-9])(bv[0-9A-Za-z]{10})(?![A-Za-z0-9])/i.exec(
    text,
  )?.[1];
  if (bv) return 'BV' + bv.slice(2);
  const av = /(?<![A-Za-z0-9])av(\d+)(?![A-Za-z0-9])/i.exec(text)?.[1];
  return av ? avToBv(BigInt(av)) : null;
}

/** 仅将 b23.tv 的链接交给短链解析。 */
export function b23Url(text: string): string | null {
  const start = text.search(/https?:\/\//i);
  const candidate = (start < 0 ? text : text.slice(start)).replace(
    /[),.;!?，。！？）]+$/,
    '',
  );
  try {
    const url = new URL(
      /^https?:\/\//i.test(candidate) ? candidate : 'https://' + candidate,
    );
    return /(^|\.)b23\.tv$/i.test(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** 提取 B 站用户空间编号，合集、系列和收藏夹链接由各自路由处理。 */
export function uploaderIdFromText(text: string): number | null {
  const start = text.search(/https?:\/\//i);
  const candidate = (start < 0 ? text : text.slice(start)).replace(
    /[),.;!?，。！？）]+$/,
    '',
  );
  try {
    const url = new URL(
      /^https?:\/\//i.test(candidate) ? candidate : 'https://' + candidate,
    );
    if (url.searchParams.has('fid')) return null;
    let match: RegExpMatchArray | null = null;
    if (url.hostname.toLowerCase() === 'space.bilibili.com') {
      match = /^\/(\d+)(?:\/|$)/.exec(url.pathname);
      if (/^\/\d+\/lists(?:\/|$)/i.test(url.pathname)) return null;
    } else if (/(^|\.)bilibili\.com$/i.test(url.hostname)) {
      match = /^\/space\/(\d+)(?:\/|$)/i.exec(url.pathname);
    }
    if (!match) return null;
    const mid = Number(match[1]);
    if (!Number.isSafeInteger(mid) || mid <= 0)
      throw new Error('空间用户编号无效');
    return mid;
  } catch (error) {
    if (error instanceof Error && error.message === '空间用户编号无效')
      throw error;
    return null;
  }
}

/** 识别 B 站收藏夹链接，合集使用独立类型。 */
export function favoriteIdFromText(text: string): number | null {
  const start = text.search(/https?:\/\//i);
  const candidate = (start < 0 ? text : text.slice(start)).replace(
    /[),.;!?，。！？）]+$/,
    '',
  );
  try {
    const url = new URL(
      /^https?:\/\//i.test(candidate) ? candidate : 'https://' + candidate,
    );
    if (!/(^|\.)bilibili\.com$/i.test(url.hostname)) return null;
    const id = url.searchParams.get('fid');
    const type = url.searchParams.get('ctype');
    if (!id || (type && type !== '11')) return null;
    if (!/^\d+$/.test(id)) throw new Error('收藏夹编号无效');
    const value = Number(id);
    if (!Number.isSafeInteger(value) || value <= 0)
      throw new Error('收藏夹编号无效');
    return value;
  } catch (error) {
    if (error instanceof Error && error.message === '收藏夹编号无效')
      throw error;
    return null;
  }
}

export type CollectionLink = { type: 'collection' | 'series'; id: number };

/** 识别 B 站合集与系列链接，并区分系列类型。 */
export function collectionFromText(text: string): CollectionLink | null {
  const start = text.search(/https?:\/\//i);
  const candidate = (start < 0 ? text : text.slice(start)).replace(
    /[),.;!?，。！？）]+$/,
    '',
  );
  try {
    const url = new URL(
      /^https?:\/\//i.test(candidate) ? candidate : 'https://' + candidate,
    );
    if (!/(^|\.)bilibili\.com$/i.test(url.hostname)) return null;
    let id: string | null = null;
    let type: CollectionLink['type'] = 'collection';
    if (url.searchParams.get('ctype') === '21') {
      id = url.searchParams.get('fid');
    } else if (url.hostname.toLowerCase() === 'space.bilibili.com') {
      id = /^\/\d+\/lists\/(\d+)(?:\/|$)/i.exec(url.pathname)?.[1] ?? null;
      if (url.searchParams.get('type') === 'series') type = 'series';
    }
    if (!id) return null;
    const value = Number(id);
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(value) || value <= 0)
      throw new Error('合集编号无效');
    return { type, id: value };
  } catch (error) {
    if (error instanceof Error && error.message === '合集编号无效') throw error;
    return null;
  }
}
