declare module 'qrcode/lib/core/qrcode' {
  export function create(text: string, options?: {errorCorrectionLevel?: string}): {
    modules: {size: number; get(row: number, column: number): boolean};
  };
}
declare module 'set-cookie-parser' {
  export function splitCookiesString(value: string): string[];
  export function parse(value: string[]): {name: string; value: string}[];
}

