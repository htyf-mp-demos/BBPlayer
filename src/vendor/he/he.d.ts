/** HTML 字符引用解码，与原版使用的 he 1.2.0 一致。 */
declare const he: { decode(input: string, options?: { isAttributeValue?: boolean; strict?: boolean }): string };

export default he;
