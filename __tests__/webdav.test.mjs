import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createCloudBackup,
  joinWebDavPath,
  normalizeDirectory,
} from '../src/backup/webdav.ts';

const emptyStore = {
  getAllKeys: () => [],
  getString: () => undefined,
  getNumber: () => undefined,
  getBoolean: () => undefined,
  set() {},
  remove() {},
};
const codec = {
  encode: value => new TextEncoder().encode(value).buffer,
  decode: value => new TextDecoder().decode(value),
};

test('复用原版 WebDAV 客户端列出云备份并读取小程序备份', async context => {
  const xml = `<?xml version="1.0" encoding="utf-8"?>
  <d:multistatus xmlns:d="DAV:">
  <d:response><d:href>/dav/BBPlayer/</d:href><d:propstat><d:status>HTTP/1.1 200 OK</d:status><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop></d:propstat></d:response>
  <d:response><d:href>/dav/BBPlayer/backup-htyf-2026.json</d:href><d:propstat><d:status>HTTP/1.1 200 OK</d:status><d:prop><d:resourcetype/><d:getcontentlength>90</d:getcontentlength><d:getlastmodified>Thu, 01 Jan 2026 00:00:00 GMT</d:getlastmodified></d:prop></d:propstat></d:response>
  <d:response><d:href>/dav/BBPlayer/backup-original.bbplayer</d:href><d:propstat><d:status>HTTP/1.1 200 OK</d:status><d:prop><d:resourcetype/><d:getcontentlength>100</d:getcontentlength></d:prop></d:propstat></d:response>
  </d:multistatus>`;
  context.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = String(input);
    if (init.method === 'PROPFIND')
      return new Response(xml, {
        status: 207,
        headers: { 'content-type': 'application/xml' },
      });
    if (init.method === 'GET' && url.endsWith('.json'))
      return new Response(
        JSON.stringify({
          format: 'bbplayer-htyf',
          version: 1,
          exportedAt: '2026-01-01T00:00:00Z',
          values: {},
        }),
      );
    throw new Error(`意外请求 ${init.method} ${url}`);
  });
  const cloud = createCloudBackup(
    {
      baseUrl: 'https://example.com/dav',
      username: 'user',
      directory: '/BBPlayer',
    },
    'password',
    emptyStore,
    codec,
  );
  const entries = await cloud.list();
  assert.equal(entries.length, 2);
  const target = entries.find(entry => entry.name.endsWith('.json'));
  assert.equal((await cloud.read(target)).data.format, 'bbplayer-htyf');
  assert.equal(normalizeDirectory(' //BBPlayer// '), '/BBPlayer');
  assert.equal(joinWebDavPath('BBPlayer', 'file.json'), '/BBPlayer/file.json');
});

test('云端上传保留版本化小程序备份与原版目录规则', async context => {
  let uploaded;
  context.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = String(input);
    if (init.method === 'PROPFIND')
      return new Response(
        '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>/dav/BBPlayer/</d:href><d:propstat><d:status>HTTP/1.1 200 OK</d:status><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop></d:propstat></d:response></d:multistatus>',
        { status: 207 },
      );
    if (init.method === 'MKCOL') return new Response(null, { status: 201 });
    if (init.method === 'PUT') {
      uploaded = { url, data: JSON.parse(new TextDecoder().decode(init.body)) };
      return new Response(null, { status: 201 });
    }
    throw new Error(`意外请求 ${init.method} ${url}`);
  });
  const cloud = createCloudBackup(
    {
      baseUrl: 'https://example.com/dav',
      username: 'user',
      directory: 'BBPlayer',
    },
    'password',
    emptyStore,
    codec,
    async backup => ({ ...backup, values: { ...backup.values, startup_screen: 'library' } }),
  );
  const path = await cloud.upload();
  assert.match(path, /^\/BBPlayer\/backup-htyf-.*\.json$/);
  assert.match(uploaded.url, /\/dav\/BBPlayer\/backup-htyf-/);
  assert.equal(uploaded.data.format, 'bbplayer-htyf');
  assert.equal(uploaded.data.values.startup_screen, 'library');
});
