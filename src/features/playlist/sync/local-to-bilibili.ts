/** 原版按视频而非分 P 同步，重复视频只计算一次。 */
export function diffBilibiliVideos(local: readonly string[], remote: readonly string[]) {
  const localIds = new Set(local.filter(Boolean));
  const remoteIds = new Set(remote.filter(Boolean));

  return {
    toAdd: [...localIds].filter(id => !remoteIds.has(id)),
    toRemove: [...remoteIds].filter(id => !localIds.has(id)),
  };
}

/** 先逐首添加，再分批删除；添加失败时保留远端条目，避免丢失。 */
export async function syncBilibiliVideos(options: {
  toAdd: readonly string[];
  toRemove: readonly string[];
  add: (bvid: string) => Promise<void>;
  remove: (bvids: string[]) => Promise<void>;
  delay: () => Promise<void>;
  isCurrent: () => boolean;
  onProgress: (completed: number, total: number) => void;
}) {
  const total = options.toAdd.length + options.toRemove.length;
  let completed = 0;
  const failedAdditions: string[] = [];

  for (const bvid of options.toAdd) {
    if (!options.isCurrent()) return { canceled: true, completed, failedAdditions };

    try { await options.add(bvid); } catch { failedAdditions.push(bvid); }

    completed += 1;
    options.onProgress(completed, total);

    if (!options.isCurrent()) return { canceled: true, completed, failedAdditions };
    await options.delay();
  }

  if (failedAdditions.length) return { canceled: false, completed, failedAdditions };

  for (let index = 0; index < options.toRemove.length; index += 20) {
    if (!options.isCurrent()) return { canceled: true, completed, failedAdditions };
    const chunk = options.toRemove.slice(index, index + 20);

    await options.remove(chunk);
    completed += chunk.length;
    options.onProgress(completed, total);
  }

  return { canceled: false, completed, failedAdditions };
}
