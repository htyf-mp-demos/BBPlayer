import {
  Buffer,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'react-native-quick-crypto';
import type { NeteaseCrypto } from './netease';

const alphabet =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** 使用模板提供的原生加密模块，不修改宿主依赖。 */
export const neteaseCrypto: NeteaseCrypto = {
  randomSecret() {
    return Array.from(
      randomBytes(16),
      byte => alphabet[byte % alphabet.length],
    ).join('');
  },
  aesCbc(text, key) {
    const cipher = createCipheriv(
      'aes-128-cbc',
      Buffer.from(key),
      Buffer.from('0102030405060708'),
    );
    return cipher.update(text, 'utf8', 'base64') + cipher.final('base64');
  },
  aesEcb(text, key) {
    const cipher = createCipheriv(
      'aes-128-ecb',
      Buffer.from(key),
      Buffer.alloc(0),
    );
    return (
      cipher.update(text, 'utf8', 'hex') + cipher.final('hex')
    ).toUpperCase();
  },
  decryptEcb(data, key) {
    const cipher = createDecipheriv(
      'aes-128-ecb',
      Buffer.from(key),
      Buffer.alloc(0),
    );
    const decrypted = Buffer.concat([
      cipher.update(Buffer.from(data)),
      cipher.final(),
    ]);
    return decrypted.toString('utf8');
  },
};
