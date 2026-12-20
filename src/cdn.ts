export type CdnPreference = 'auto' | 'ali' | 'tencent' | 'huawei' | 'akamai';

export const CDN_OPTIONS: { id: CdnPreference; label: string }[] = [
  { id: 'auto', label: '自动（常规 CDN 优先）' },
  { id: 'ali', label: '阿里云' },
  { id: 'tencent', label: '腾讯云' },
  { id: 'huawei', label: '华为云' },
  { id: 'akamai', label: 'Akamai' },
];

export function cdnProvider(hostname: string): CdnPreference {
  const host = hostname.toLowerCase();
  if (host === 'upos-hz-mirrorakam.akamaized.net') return 'akamai';
  if (!host.endsWith('.bilivideo.com')) return 'auto';
  if (host.startsWith('upos-sz-mirrorali')) return 'ali';
  if (
    host.startsWith('upos-sz-mirrorcos') ||
    host === 'upos-tf-all-tx.bilivideo.com'
  )
    return 'tencent';
  if (
    host.startsWith('upos-sz-mirrorhw') ||
    host.startsWith('upos-sz-mirror08') ||
    host === 'upos-tf-all-hw.bilivideo.com'
  )
    return 'huawei';
  return 'auto';
}

export function isMcdnUrl(value: string): boolean {
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  return (
    url.searchParams.get('os') === 'mcdn' ||
    /(^|\.)mcdn\.bilivideo\.(com|cn|net)$/.test(host) ||
    (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) &&
      /^\/v\d+\/resource(?:\/.*)?$/.test(url.pathname))
  );
}

/** 保留签名地址及同组内的原始顺序，mcdn 始终作为最后兜底。 */
export function orderCdnUrls(
  urls: string[],
  preference: CdnPreference,
): string[] {
  const preferred: string[] = [];
  const regular: string[] = [];
  const fallback: string[] = [];
  for (const url of urls) {
    if (isMcdnUrl(url)) fallback.push(url);
    else if (
      preference !== 'auto' &&
      cdnProvider(new URL(url).hostname) === preference
    )
      preferred.push(url);
    else regular.push(url);
  }
  return [...preferred, ...regular, ...fallback];
}
