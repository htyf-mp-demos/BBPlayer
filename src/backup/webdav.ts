// 路径规则复用 apps/mobile/src/lib/backup/webdav.ts。
import {
  configureWebDavTransport,
  createWebDavClient,
  type WebDavEntry,
} from './webdav-client.ts';
import { createBackup, parseBackup, type Backup, type KeyValueStore } from './format.ts';
import { readOriginalBackup } from './original.ts';
import type { PendingBackup } from './native';

export interface WebDavConfig {
  baseUrl: string;
  username: string;
  directory: string;
}
export interface Utf8Codec {
  encode(value: string): ArrayBuffer;
  decode(value: ArrayBuffer): string;
}
let transportReady = false;
export function normalizeDirectory(value: string): string {
  const segments = value
    .trim()
    .split('/')
    .filter(segment => segment.length > 0);
  return `/${segments.join('/') || 'BBPlayer'}`;
}
export function joinWebDavPath(directory: string, name: string): string {
  return `${normalizeDirectory(directory)}/${name}`;
}

export function createCloudBackup(
  config: WebDavConfig,
  password: string,
  store: KeyValueStore,
  codec: Utf8Codec,
  prepare: (backup: Backup) => Promise<Backup> = async backup => backup,
) {
  if (!config.username.trim() || !password)
    throw new Error('WebDAV 用户名和密码不能为空');
  if (!transportReady) {
    configureWebDavTransport((input, init) =>
      globalThis.fetch(input instanceof URL ? input.toString() : input, init),
    );
    transportReady = true;
  }
  const client = createWebDavClient({
    baseUrl: config.baseUrl.trim(),
    username: config.username.trim(),
    password,
  });
  const directory = normalizeDirectory(config.directory);
  return {
    async check() {
      await client.checkConnection('/');
      await client.ensureDirectory(directory);
      await client.checkConnection(directory);
    },
    async list() {
      const entries = await client.listDirectory(directory);
      return entries
        .filter(
          entry =>
            entry.type === 'file' &&
            (/^backup-.+\.bbplayer$/.test(entry.name) ||
              /^backup-htyf-.+\.json$/.test(entry.name)),
        )
        .sort(
          (a, b) =>
            (b.lastModified?.getTime() ?? 0) - (a.lastModified?.getTime() ?? 0),
        );
    },
    async upload() {
      await client.ensureDirectory(directory);
      const time = new Date()
        .toISOString()
        .replaceAll(':', '-')
        .replace('.', '-');
      const path = joinWebDavPath(directory, `backup-htyf-${time}.json`);
      const bytes = codec.encode(JSON.stringify(await prepare(createBackup(store))));
      if (bytes.byteLength > 20 * 1024 * 1024) throw new Error('备份文件超过 20 MB');
      await client.uploadFile(path, bytes);
      return path;
    },
    async read(entry: WebDavEntry): Promise<PendingBackup> {
      if (entry.size > 20 * 1024 * 1024) throw new Error('备份文件超过 20 MB');
      const bytes = await client.downloadFile(entry.path);
      if (bytes.byteLength > 20 * 1024 * 1024)
        throw new Error('备份文件超过 20 MB');
      if (/^backup-.+\.bbplayer$/.test(entry.name))
        return {
          kind: 'original',
          data: await readOriginalBackup(new Uint8Array(bytes)),
        };
      if (!/^backup-htyf-.+\.json$/.test(entry.name))
        throw new Error('不支持的云备份格式');
      return { kind: 'current', data: parseBackup(codec.decode(bytes)) };
    },
  };
}
