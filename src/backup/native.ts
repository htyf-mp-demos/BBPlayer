import * as FS from '@dr.pogodin/react-native-fs';
import {
  keepLocalCopy,
  pick,
  saveDocuments,
  types,
} from '@react-native-documents/picker';
import { htyf } from '../../app.json';
import { storage } from '../storage';
import { Buffer } from 'react-native-quick-crypto';
import { readOriginalBackup, type OriginalImport } from './original';
import { embedTrackCovers } from './covers';
import {
  createBackup,
  parseBackup,
  restoreBackup,
  type Backup,
} from './format';

const maxSize = 20 * 1024 * 1024;
const localPath = (uri: string) =>
  decodeURIComponent(uri.replace(/^file:\/\//, ''));

export const prepareBackupCovers = (backup: Backup) => embedTrackCovers(
  backup,
  `${FS.DocumentDirectoryPath}/${htyf.appid}/track-covers`,
  path => FS.readFile(path, 'base64'),
);

export async function exportLocalBackup() {
  const filename = `bbplayer-htyf-${Date.now()}.json`;
  const directory = `${FS.CachesDirectoryPath}/${htyf.appid}/backup`;
  const path = `${directory}/${filename}`;
  await FS.mkdir(directory);
  try {
    const backup = JSON.stringify(await prepareBackupCovers(createBackup(storage)), null, 2);
    if (Buffer.byteLength(backup, 'utf8') > maxSize) throw new Error('备份文件超过 20 MB');
    await FS.writeFile(path, backup, 'utf8');
    const result = await saveDocuments({
      sourceUris: [encodeURI(`file://${path}`)],
      fileName: filename,
      mimeType: 'application/json',
      copy: true,
    });
    if (result[0].error) throw new Error(result[0].error);
  } finally {
    if (await FS.exists(path)) await FS.unlink(path);
  }
}

/** 先复制并验证文件，再交给界面展示预览和请求确认。 */
export type PendingBackup =
  | { kind: 'current'; data: Backup }
  | { kind: 'original'; data: OriginalImport };

export async function pickLocalBackup(): Promise<PendingBackup> {
  const [file] = await pick({ type: [types.allFiles], mode: 'import' });
  if (file.size !== null && file.size > maxSize)
    throw new Error('备份文件超过 20 MB');
  const [copy] = await keepLocalCopy({
    files: [{ uri: file.uri, fileName: `bbplayer-restore-${Date.now()}.json` }],
    destination: 'cachesDirectory',
  });
  if (copy.status !== 'success')
    throw new Error(copy.copyError || '无法读取备份文件');
  const path = localPath(copy.localUri);
  try {
    const info = await FS.stat(path);
    if (Number(info.size) > maxSize) throw new Error('备份文件超过 20 MB');
    const bytes = Buffer.from(await FS.readFile(path, 'base64'), 'base64');
    if (bytes[0] === 0x50 && bytes[1] === 0x4b)
      return {
        kind: 'original',
        data: await readOriginalBackup(Uint8Array.from(bytes)),
      };
    return { kind: 'current', data: parseBackup(bytes.toString('utf8')) };
  } finally {
    if (await FS.exists(path)) await FS.unlink(path);
  }
}

export function applyLocalBackup(backup: Backup) {
  restoreBackup(storage, backup);
}
