import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  phoneCaptcha,
  sendPhoneCode,
  loginPhoneCode,
  geetestHtml,
  allowCaptchaNavigation,
} from '../src/phone-auth.ts';

test('短信登录沿用 B 站协议，不发送旧 Cookie 并校验新凭据', async () => {
  const calls = [];
  const transport = async (url, options) => {
    calls.push({ url: new URL(url), options });
    assert.equal(options.credentials, 'omit');
    assert.equal(options.headers.Cookie, undefined);
    if (url.includes('/captcha?'))
      return Response.json({
        code: 0,
        data: { token: 'token', geetest: { gt: 'gt', challenge: 'challenge' } },
      });
    if (url.endsWith('/sms/send'))
      return Response.json({ code: 0, data: { captcha_key: 'key' } });
    return Response.json(
      { code: 0, data: {} },
      {
        headers: {
          'set-cookie': 'SESSDATA=session; Path=/, bili_jct=csrf; Path=/',
        },
      },
    );
  };
  const signal = new AbortController().signal;
  const captcha = await phoneCaptcha(transport, signal);
  const key = await sendPhoneCode(
    transport,
    '13800138000',
    captcha.token,
    { challenge: 'c', validate: 'v', seccode: 's' },
    signal,
  );
  const cookie = await loginPhoneCode(
    transport,
    '13800138000',
    '123456',
    key,
    signal,
  );
  assert.match(cookie, /SESSDATA=session/);
  assert.match(cookie, /bili_jct=csrf/);
  assert.equal(
    new URLSearchParams(calls[1].options.body).get('source'),
    'main_mini_login',
  );
  assert.equal(
    new URLSearchParams(calls[2].options.body).get('captcha_key'),
    'key',
  );
  await assert.rejects(
    loginPhoneCode(
      async () =>
        Response.json(
          { code: 0, data: {} },
          { headers: { 'set-cookie': 'SESSDATA=only' } },
        ),
      '1',
      '1234',
      'k',
      signal,
    ),
    /不完整/,
  );
});

test('安全验证页面对脚本参数转义，阻止终止脚本', () => {
  const html = geetestHtml('</script><script>alert(1)</script>', 'challenge');
  assert.ok(!html.includes('</script><script>alert(1)'));
  assert.ok(html.includes('\\u003c/script>'));
});

test('验证页阻止顶层跳转，只允许初始页面和验证子框架', () => {
  assert.equal(allowCaptchaNavigation('https://www.bilibili.com/', true), true);
  assert.equal(allowCaptchaNavigation('about:blank', true), true);
  assert.equal(
    allowCaptchaNavigation('https://www.bilibili.com.evil.test/', true),
    false,
  );
  assert.equal(
    allowCaptchaNavigation('https://www.bilibili.com/other', true),
    false,
  );
  assert.equal(allowCaptchaNavigation('javascript:alert(1)', true), false);
  assert.equal(
    allowCaptchaNavigation('https://api.geetest.com/frame', false),
    true,
  );
});
