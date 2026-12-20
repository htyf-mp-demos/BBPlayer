import { parse, splitCookiesString } from 'set-cookie-parser';

const base = 'https://passport.bilibili.com/x/passport-login';
const headers = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://www.bilibili.com/',
  Origin: 'https://www.bilibili.com',
};
type Transport = typeof globalThis.fetch;
async function request<T>(
  transport: Transport,
  path: string,
  signal: AbortSignal,
  body?: URLSearchParams,
) {
  const response = await transport(base + path, {
    method: body ? 'POST' : 'GET',
    signal,
    credentials: 'omit',
    headers: {
      ...headers,
      ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    ...(body ? { body: body.toString() } : {}),
  });
  if (!response.ok) throw new Error(`请求失败（HTTP ${response.status}）`);
  const result = (await response.json()) as {
    code: number;
    message?: string;
    data?: T;
  };
  if (result.code !== 0 || !result.data)
    throw new Error(result.message || `请求失败（${result.code}）`);
  return { data: result.data, response };
}
export async function phoneCaptcha(transport: Transport, signal: AbortSignal) {
  const { data } = await request<{
    token: string;
    geetest: { gt: string; challenge: string };
  }>(transport, `/captcha?source=main_web&t=${Date.now()}`, signal);
  if (!data.token || !data.geetest?.gt || !data.geetest.challenge)
    throw new Error('安全验证信息无效');
  return data;
}
export async function sendPhoneCode(
  transport: Transport,
  tel: string,
  token: string,
  verification: { challenge: string; validate: string; seccode: string },
  signal: AbortSignal,
) {
  const { data } = await request<{ captcha_key: string }>(
    transport,
    '/web/sms/send',
    signal,
    new URLSearchParams({
      cid: '86',
      tel,
      source: 'main_mini_login',
      token,
      ...verification,
    }),
  );
  if (!data.captcha_key) throw new Error('短信验证码请求结果无效');
  return data.captcha_key;
}
export async function loginPhoneCode(
  transport: Transport,
  tel: string,
  code: string,
  captchaKey: string,
  signal: AbortSignal,
) {
  const { response } = await request<object>(
    transport,
    '/web/login/sms',
    signal,
    new URLSearchParams({
      cid: '86',
      tel,
      code,
      source: 'main_mini_login',
      captcha_key: captchaKey,
      keep: '1',
    }),
  );
  const header = response.headers.get('set-cookie');
  if (!header) throw new Error('登录成功但未获取到 Cookie');
  const entries = parse(splitCookiesString(header));
  if (
    !entries.some(entry => entry.name === 'SESSDATA') ||
    !entries.some(entry => entry.name === 'bili_jct')
  )
    throw new Error('登录成功但 Cookie 不完整');
  return entries.map(entry => `${entry.name}=${entry.value}`).join('; ');
}
/** 使用 JSON 和脚本安全转义，防止参数终止内嵌 script。 */
export function geetestHtml(gt: string, challenge: string) {
  const encode = (value: string) =>
    JSON.stringify(value)
      .replace(/</g, '\\u003c')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:sans-serif;background:#f7f2f8;text-align:center;padding:24px}#captcha{margin:20px auto;max-width:340px}</style></head><body><h3>请完成安全验证</h3><div id="captcha"></div><p id="error"></p><script src="https://static.geetest.com/static/js/gt.0.4.9.js"></script><script>initGeetest({gt:${encode(gt)},challenge:${encode(challenge)},offline:false,new_captcha:true,product:'popup',width:'100%',https:true},function(c){c.appendTo('#captcha');c.onSuccess(function(){var r=c.getValidate();window.ReactNativeWebView.postMessage(JSON.stringify({challenge:r.geetest_challenge,validate:r.geetest_validate,seccode:r.geetest_seccode}));});c.onError(function(){document.getElementById('error').textContent='验证出错，请返回后重试';});});</script></body></html>`;
}

/** 内嵌验证页允许子框架加载，但顶层不能跳转到其他网站。 */
export function allowCaptchaNavigation(
  url: string,
  isTopFrame: boolean,
): boolean {
  if (!isTopFrame) return true;
  if (url === 'about:blank') return true;
  try {
    const target = new URL(url);
    return (
      target.protocol === 'https:' &&
      target.hostname === 'www.bilibili.com' &&
      target.port === '' &&
      target.pathname === '/' &&
      !target.search &&
      !target.hash &&
      !target.username &&
      !target.password
    );
  } catch {
    return false;
  }
}
