/** 只将安装文件的 Base64 数据交给离线播放器，禁止 WebView 发起外部请求。 */
export function createSvgaHtml(base64: string, svgaPlayer: string): string {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length > 12 * 1024 * 1024) throw new Error('动效数据无效');

  if (/<\/script/i.test(svgaPlayer)) throw new Error('播放器脚本无效');

  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; connect-src data: blob:"><style>html,body{margin:0;width:100%;height:100%;background:transparent}canvas{width:100%;height:100%}</style></head><body><canvas id="canvas" width="192" height="192"></canvas><script>${svgaPlayer}</script><script>(async()=>{try{const parser=new SVGA.Parser({isDisableWebWorker:true,isDisableImageBitmapShim:true});const movie=await parser.load('data:application/octet-stream;base64,${base64}');const player=new SVGA.Player({container:document.getElementById('canvas'),loop:1});await player.mount(movie);player.onEnd=()=>window.ReactNativeWebView.postMessage('finished');player.start()}catch(error){window.ReactNativeWebView.postMessage('error')}})();</script></body></html>`;
}
