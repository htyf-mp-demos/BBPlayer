import * as FS from '@dr.pogodin/react-native-fs';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { parseCover, squareCoverCrop, type CoverImage } from './cover';

/** 裁剪临时副本，不修改下载时缓存的原始封面。 */
export async function cropExportCover(image: CoverImage, directory: string): Promise<CoverImage> {
  if (image.width === image.height) return image;

  const source = `${directory}/cover-crop-source.${image.mime === 'image/png' ? 'png' : 'jpg'}`;
  let output: string | undefined;

  try {
    await FS.writeFile(source, image.data.slice().buffer, 'ArrayBuffer');

    const result = await manipulateAsync(`file://${source}`, [{ crop: squareCoverCrop(image.width, image.height) }], {
      format: image.mime === 'image/png' ? SaveFormat.PNG : SaveFormat.JPEG,
      compress: 1,
    });

    output = decodeURIComponent(result.uri.replace(/^file:\/\//, ''));
    const cropped = parseCover(new Uint8Array(await FS.readFile(output, 'ArrayBuffer')));

    if (!cropped || cropped.width !== cropped.height) throw new Error('封面裁剪失败');

    return cropped;
  } finally {
    if (output) await FS.unlink(output).catch(() => {});
    await FS.unlink(source).catch(() => {});
  }
}
