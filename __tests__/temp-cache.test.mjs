import { test } from 'node:test';
import assert from 'node:assert/strict';
import { staleExportDirectories } from '../src/downloads/temp-cache.ts';

test('只识别超过一天且不在使用中的本应用导出临时目录', () => {
  const now = 1_800_000_000_000;
  const old = now - 86_400_001;
  const active = `export-${old}-active`;
  const stale = `export-${old}-abc123`;
  assert.deepEqual(staleExportDirectories([
    stale, active, `export-${now}-recent`, `export-${now + 1}-future`,
    `../export-${old}-abc`, `export-${old}-abc/other`, 'backup', 'logs',
  ], new Set([active]), now), [stale]);
});
