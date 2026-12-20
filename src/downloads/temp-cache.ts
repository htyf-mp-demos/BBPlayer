/** 崩溃后遗留的导出目录；只识别本应用生成的名称。 */
export function staleExportDirectories(names: string[], active: ReadonlySet<string>, now: number): string[] {
  const age = 24 * 60 * 60 * 1000;
  return names.filter(name => {
    const match = /^export-(\d{13})-[a-z0-9]+$/.exec(name);
    if (!match || active.has(name)) return false;
    const created = Number(match[1]);
    return Number.isSafeInteger(created) && created <= now - age;
  });
}
