/** B 站音质偏好；无损和杜比使用实际音轨 ID 保存，普通请求仍使用 192k。 */
export type AudioQuality = 30216 | 30232 | 30280 | 30251 | 30250;

export interface AudioQualityOption { id: AudioQuality; label: string; name: string; badge: string; description: string }

const qualityOptions: AudioQualityOption[] = [
  { id: 30216, label: '省流 64k', name: '省流', badge: '64k', description: '最省流量，能听个响。' },
  { id: 30232, label: '标准 132k', name: '标准', badge: '132k', description: '普通耳机够用。' },
  { id: 30280, label: '高品 192k', name: '高品', badge: '192k', description: '音质和流量兼顾，推荐。' },
  { id: 30251, label: 'Hi-Res 无损', name: 'Hi-Res 无损', badge: '无损', description: '无损音质，需要大会员。' },
  { id: 30250, label: '杜比全景声', name: '杜比全景声', badge: '杜比', description: '空间音频，需要大会员，设备也要支持。' },
];

export function visibleAudioQualities(loggedIn: boolean, isVip: boolean) {
  return qualityOptions.slice(0, loggedIn ? (isVip ? 5 : 3) : 2);
}

/** 原版在资料暂不可用时根据 Cookie 保留普通登录档位，不推测大会员状态。 */
export function resolveQualityAccount(hasCookie: boolean, account?: { isLogin?: boolean; vipStatus?: number; vip?: { status?: number } | null } | null) {
  if (!hasCookie || account?.isLogin === false) return { loggedIn: false, vip: false };

  return { loggedIn: true, vip: account?.vipStatus === 1 || account?.vip?.status === 1 };
}

export function audioQualityLabel(quality: AudioQuality) {
  return qualityOptions.find(option => option.id === quality)?.label ?? '高品 192k';
}

/** 仅显示接口明确标识的音轨，不将未知编码推断成高品。 */
export function reportedAudioQualityLabel(id: number | undefined): string | undefined {
  return qualityOptions.find(option => option.id === id)?.label;
}

export interface AudioCandidateQuality {
  url: string;
  quality: number;
}

/** 降级或无法确认音轨时允许重新尝试，下载文件无需重新取流。 */
export function qualityChangeAction(input: {
  previous: AudioQuality;
  next: AudioQuality;
  hasTrack: boolean;
  offlineOnly: boolean;
  currentUrl?: string;
  reportedQuality?: number;
  loading?: boolean;
}): 'unchanged' | 'loading' | 'no-track' | 'downloaded' | 'reload' {
  if (input.previous === input.next) {
    if (!input.hasTrack || input.offlineOnly || input.currentUrl?.startsWith('file://')) return 'unchanged';

    if (input.loading) return 'loading';

    return input.reportedQuality === input.next ? 'unchanged' : 'reload';
  }

  if (!input.hasTrack) return 'no-track';

  if (input.offlineOnly || input.currentUrl?.startsWith('file://')) return 'downloaded';

  return 'reload';
}

export interface AudioStream {
  id: number;
  baseUrl?: string;
  base_url?: string;
  backupUrl?: string[];
  backup_url?: string[];
}

export interface AudioDash {
  audio?: AudioStream[];
  dolby?: { audio?: AudioStream[] | null } | null;
  flac?: { audio?: AudioStream | null } | null;
}

export function normalAudioQuality(quality: AudioQuality): 30216 | 30232 | 30280 {
  return quality === 30216 || quality === 30232 ? quality : 30280;
}

/** 接口可能包含空条目；只保留具有数值音质 ID 的音轨。 */
function validAudioTracks(value: AudioStream[] | null | undefined): AudioStream[] {
  return Array.isArray(value) ? value.filter(track => Number.isFinite(track?.id)) : [];
}

/** 与原版一致：杜比优先，其次 Hi-Res，最后使用普通音轨。 */
export function selectAudioStream(dash: AudioDash | undefined, quality: AudioQuality) {
  if (!dash) return undefined;

  const dolby = validAudioTracks(dash.dolby?.audio);

  if (quality === 30250 && dolby.length) return dolby[0];

  if ((quality === 30250 || quality === 30251) && Number.isFinite(dash.flac?.audio?.id)) return dash.flac?.audio ?? undefined;

  const tracks = validAudioTracks(dash.audio);
  const requested = normalAudioQuality(quality);
  const lower = tracks.filter(track => track.id <= requested);

  if (lower.length) {
    return lower.reduce((best, track) => track.id > best.id ? track : best);
  }

  return tracks.reduce<AudioStream | undefined>(
    (best, track) => !best || track.id < best.id ? track : best, undefined,
  );
}

/** 同一音轨的 CDN 节点先试完，再尝试下一种音轨。 */
export function playbackAudioStreams(dash: AudioDash | undefined, quality: AudioQuality): AudioStream[] {
  const selected = selectAudioStream(dash, quality);

  if (!selected) return [];

  const candidates = [selected];

  const dolby = validAudioTracks(dash?.dolby?.audio);
  const normalTracks = validAudioTracks(dash?.audio);

  if (quality === 30250 && dolby.includes(selected)) {
    for (const track of dolby) if (!candidates.includes(track)) candidates.push(track);
  }

  if (quality === 30250 && dolby.includes(selected) && Number.isFinite(dash?.flac?.audio?.id) && dash?.flac?.audio) {
    candidates.push(dash.flac.audio);
  }

  if (quality === 30250 || quality === 30251) {
    const normal = selectAudioStream(dash, 30280);

    if (normal && !candidates.includes(normal)) candidates.push(normal);
  }

  // 同一音轨的镜像都失败后，先尝试同码率的其他表示，再尝试低码率。
  const normalSelected = candidates.find(candidate => normalTracks.includes(candidate));

  if (normalSelected) {
    const alternatives = normalTracks
      .filter(track => track !== normalSelected && track.id <= normalSelected.id)
      .slice()
      .sort((a, b) => b.id - a.id);

    for (const track of alternatives) if (!candidates.includes(track)) candidates.push(track);
  }

  return candidates;
}
