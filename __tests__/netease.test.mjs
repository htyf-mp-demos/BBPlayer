import assert from 'node:assert/strict';
import {
  createCipheriv,
  createDecipheriv,
  publicEncrypt,
  constants,
} from 'node:crypto';
import { test } from 'node:test';
import {
  createNeteaseProvider,
  encryptNeteaseSecret,
} from '../src/lyrics/netease.ts';

const publicKey = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDgtQn2JZ34ZC28NWYpAUd98iZ37BUrX/aKzmFbt7clFSs6sXqHauqKWqdtLkF2KexO40H1YTX8z2lSgBBOAxLsvaklV8k4cBFK9snQXE9/DDaFt6Rr7iVZMldczhC0JNgTz+SHXT6CBHuX3e9SdB1Ua44oncaTWz7OBGLbCiK45wIDAQAB
-----END PUBLIC KEY-----`;
const secret = '0123456789abcdef';
const adapter = {
  randomSecret: () => secret,
  aesCbc(text, key) {
    const cipher = createCipheriv('aes-128-cbc', key, '0102030405060708');
    return cipher.update(text, 'utf8', 'base64') + cipher.final('base64');
  },
  aesEcb(text, key) {
    const cipher = createCipheriv('aes-128-ecb', key, null);
    return (
      cipher.update(text, 'utf8', 'hex') + cipher.final('hex')
    ).toUpperCase();
  },
  decryptEcb(data, key) {
    const cipher = createDecipheriv('aes-128-ecb', key, null);
    return Buffer.concat([
      cipher.update(Buffer.from(data)),
      cipher.final(),
    ]).toString('utf8');
  },
};

test('网易云请求与原版加密协议一致并转换逐字和翻译歌词', async context => {
  const padded = Buffer.alloc(128);
  padded.write([...secret].reverse().join(''), 112);
  assert.equal(
    encryptNeteaseSecret(secret),
    publicEncrypt(
      { key: publicKey, padding: constants.RSA_NO_PADDING },
      padded,
    ).toString('hex'),
  );
  context.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    const body = new URLSearchParams(options.body);
    if (url.pathname.includes('cloudsearch')) {
      assert.equal(body.get('encSecKey'), encryptNeteaseSecret(secret));
      const decrypt = (input, key) => {
        const cipher = createDecipheriv('aes-128-cbc', key, '0102030405060708');
        return cipher.update(input, 'base64', 'utf8') + cipher.final('utf8');
      };
      const request = JSON.parse(
        decrypt(decrypt(body.get('params'), secret), '0CoJUm6Qyw8W8jud'),
      );
      assert.equal(request.s, '歌曲');
      return Response.json({
        code: 200,
        result: {
          songs: [
            { id: 123, name: '歌曲', ar: [{ name: '歌手' }], dt: 120000 },
          ],
        },
      });
    }
    const cipher = createDecipheriv('aes-128-ecb', 'e82ckenh8dichen8', null);
    const payload =
      cipher.update(body.get('params'), 'hex', 'utf8') + cipher.final('utf8');
    assert.match(payload, /^\/api\/song\/lyric\/v1-36cd479b6b5-/);
    assert.match(payload, /"id":123/);
    assert.match(payload, /"e_r":true/);
    const response = JSON.stringify({
      code: 200,
      yrc: { lyric: '[1000,1000](1000,500,0)你(1500,500,0)好' },
      ytlrc: { lyric: '[00:01.000]hello' },
    });
    const encrypted = createCipheriv('aes-128-ecb', 'e82ckenh8dichen8', null);
    return new Response(
      Buffer.concat([encrypted.update(response), encrypted.final()]),
    );
  });
  const provider = createNeteaseProvider(adapter);
  const { signal } = new AbortController();
  const results = await provider.search('歌曲', signal);
  assert.deepEqual(results[0], {
    source: 'netease',
    remoteId: '123',
    title: '歌曲',
    artist: '歌手',
    duration: 120,
  });
  assert.deepEqual(await provider.get('123', signal), {
    lrc: '[00:01.000]你<00:01.500>好<00:02.000>',
    tlyric: '[00:01.000]hello',
    romalrc: '',
  });
});
