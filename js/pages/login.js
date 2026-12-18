/* 24002120314 樊博 · 2026-12-04 */
/* ============================================================
   彧（yù）· 登录 / 注册页
   分段控件（登录 / 注册）/ 验证码与密码两种登录方式
   手机号 / 邮箱 / 密码正则校验 / 验证码倒计时 / 协议确认
   登录状态持久化 / 游客模式
   ============================================================ */

import { fanInitPage, fanSvgOf, fanShowModal, fanShowToast } from '../components.js';
import { fanStorage, fanGetQueryParam } from '../utils.js';
import { fanLoginAccount, fanRegisterAccount } from '../api.js';

/* ---------- 页面骨架：无头部、无底部导航 ---------- */
const { main } = fanInitPage({ header: false, nav: false });

/* ---------- 校验规则 ---------- */
const fanRegex = {
  phone: /^1[3-9]\d{9}$/,
  email: /^[\w.%+-]+@[\w-]+(\.[\w-]+)+$/,
  password: /^.{6,20}$/,
  code: /^\d{6}$/,
  name: /^[一-龥A-Za-z0-9_]{2,12}$/,
};

main.innerHTML = `
  <div class="fan-login">
    <div class="fan-login__brand">
      <img src="images/icons/logo.svg" class="fan-login__logo" alt="" width="68" height="68">
      <h1 class="fan-login__name">彧</h1>
      <p class="fan-login__slogan">发现更大的世界 · 成为更好的自己</p>
    </div>
    <div class="fan-card fan-login__card">
      <div class="fan-segment" id="fanAuthSegment" role="tablist" aria-label="登录或注册">
        <button type="button" class="fan-segment__item is-active" data-seg="login" role="tab" aria-selected="true">登录</button>
        <button type="button" class="fan-segment__item" data-seg="register" role="tab" aria-selected="false">注册</button>
        <span class="fan-segment__thumb" aria-hidden="true"></span>
      </div>
      <div id="fanAuthForm"></div>
    </div>
    <button type="button" class="fan-btn fan-btn--ghost fan-login__guest" data-goto="index.html">随便逛逛（游客模式）</button>
    <p class="fan-login__foot">登录即代表同意《用户协议》与《隐私政策》</p>
  </div>`;

const fanFormWrap = document.getElementById('fanAuthForm');
let fanCodeTimer = null;

/* ---------- 表单渲染 ---------- */
function fanRenderLoginForm() {
  return `
  <div class="fan-tabs fan-login-tabs" id="fanLoginTabs" role="tablist" aria-label="登录方式">
    <button type="button" class="fan-tabs__item is-active" data-lt="code" role="tab" aria-selected="true">验证码登录</button>
    <button type="button" class="fan-tabs__item" data-lt="password" role="tab" aria-selected="false">密码登录</button>
    <span class="fan-tabs__indicator" style="--tab-count:2;--tab-index:0" aria-hidden="true"></span>
  </div>
  <form id="fanLoginCodeForm" novalidate>
    <div class="fan-field">
      <label class="fan-field__label" for="fanLoginPhone">手机号</label>
      <input type="tel" id="fanLoginPhone" class="fan-input" inputmode="numeric" maxlength="11" placeholder="请输入 11 位手机号" autocomplete="tel">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="fanLoginCode">验证码</label>
      <div class="fan-code-row">
        <input type="text" id="fanLoginCode" class="fan-input" inputmode="numeric" maxlength="6" placeholder="6 位验证码" autocomplete="one-time-code">
        <button type="button" class="fan-btn fan-btn--soft" id="fanCodeBtn" data-act="send-code">获取验证码</button>
      </div>
    </div>
    <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">登录</button>
  </form>
  <form id="fanLoginPwdForm" hidden novalidate>
    <div class="fan-field">
      <label class="fan-field__label" for="fanLoginAccount">手机号 / 邮箱</label>
      <input type="text" id="fanLoginAccount" class="fan-input" maxlength="40" placeholder="请输入手机号或邮箱" autocomplete="username">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="fanLoginPassword">密码</label>
      <input type="password" id="fanLoginPassword" class="fan-input" maxlength="20" placeholder="6-20 位密码" autocomplete="current-password">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="fanLoginCaptcha">图形验证码</label>
      <div class="fan-captcha-row">
        <input type="text" id="fanLoginCaptcha" class="fan-input" maxlength="4" placeholder="4 位字符" autocomplete="off">
        <canvas class="fan-captcha-canvas" id="fanLoginCaptchaCanvas" width="96" height="38" data-captcha title="点击刷新验证码"></canvas>
      </div>
    </div>
    <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">登录</button>
  </form>`;
}

function fanRenderRegisterForm() {
  return `
  <form id="fanRegisterForm" novalidate>
    <div class="fan-field">
      <label class="fan-field__label" for="fanRegName">用户名</label>
      <input type="text" id="fanRegName" class="fan-input" maxlength="12" placeholder="2-12 位中英文、数字或下划线" autocomplete="username">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="fanRegAccount">手机号 / 邮箱</label>
      <input type="text" id="fanRegAccount" class="fan-input" maxlength="40" placeholder="请输入手机号或邮箱">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="fanRegPassword">密码</label>
      <input type="password" id="fanRegPassword" class="fan-input" maxlength="20" placeholder="6-20 位密码" autocomplete="new-password">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="fanRegConfirm">确认密码</label>
      <input type="password" id="fanRegConfirm" class="fan-input" maxlength="20" placeholder="请再次输入密码" autocomplete="new-password">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="fanRegCaptcha">图形验证码</label>
      <div class="fan-captcha-row">
        <input type="text" id="fanRegCaptcha" class="fan-input" maxlength="4" placeholder="4 位字符" autocomplete="off">
        <canvas class="fan-captcha-canvas" id="fanRegCaptchaCanvas" width="96" height="38" data-captcha title="点击刷新验证码"></canvas>
      </div>
    </div>
    <div class="fan-agree">
      <label class="fan-checkbox">
        <input type="checkbox" id="fanRegAgree">
        <span class="fan-checkbox__box">${fanSvgOf('check', 'fan-icon')}</span>
      </label>
      <span>我已阅读并同意<button type="button" class="fan-agree__link" data-act="agreement">《用户协议》</button></span>
    </div>
    <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">注册并登录</button>
  </form>`;
}

function fanSwitchForm(mode) {
  fanStopCodeTimer();
  fanFormWrap.innerHTML = mode === 'login' ? fanRenderLoginForm() : fanRenderRegisterForm();
  fanBindFormEvents(mode);
}

/* ---------- 登录 / 注册切换 ---------- */
document.getElementById('fanAuthSegment').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-seg]');
  if (!btn || btn.classList.contains('is-active')) return;
  const isSecond = btn.dataset.seg === 'register';
  const seg = document.getElementById('fanAuthSegment');
  seg.classList.toggle('is-second', isSecond);
  seg.querySelectorAll('[data-seg]').forEach((b) => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  fanSwitchForm(btn.dataset.seg);
});

/* ---------- 通用校验辅助 ---------- */
function fanMarkInvalid(input, msg) {
  const field = input.closest('.fan-field');
  input.classList.add('fan-input--invalid');
  if (!field.querySelector('.fan-field__error')) {
    const err = document.createElement('p');
    err.className = 'fan-field__error';
    err.textContent = msg;
    field.appendChild(err);
  }
}
function fanClearInvalid(input) {
  const field = input.closest('.fan-field');
  input.classList.remove('fan-input--invalid');
  field.querySelector('.fan-field__error')?.remove();
}

/* ---------- 图形验证码（canvas） ---------- */
const fanCaptchaChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function fanRandomCaptcha(length = 4) {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += fanCaptchaChars[Math.floor(Math.random() * fanCaptchaChars.length)];
  }
  return out;
}

function fanDrawCaptcha(canvas) {
  if (!canvas) return;
  const code = fanRandomCaptcha();
  const w = 96;
  const h = 38;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#26262c';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.06})`;
    ctx.beginPath();
    ctx.moveTo(Math.random() * w, Math.random() * h);
    ctx.lineTo(Math.random() * w, Math.random() * h);
    ctx.stroke();
  }
  const colors = ['#8fa9ff', '#f0c46a', '#8fe0c0', '#f0a6b5'];
  code.split('').forEach((ch, i) => {
    ctx.save();
    ctx.translate(13 + i * 21, h / 2 + 1);
    ctx.rotate((Math.random() - 0.5) * 0.5);
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
  canvas.dataset.code = code;
}

function fanSetupCaptcha(canvas) {
  if (!canvas) return;
  fanDrawCaptcha(canvas);
  canvas.addEventListener('click', () => fanDrawCaptcha(canvas));
}

function fanCheckCaptcha(inputId, canvasId) {
  const input = document.getElementById(inputId);
  const canvas = document.getElementById(canvasId);
  if (!input || !canvas) return true;
  const expected = String(canvas.dataset.code || '').toUpperCase();
  const value = input.value.trim().toUpperCase();
  if (!value || value !== expected) {
    fanMarkInvalid(input, '图形验证码错误');
    fanShowToast('图形验证码错误，请重新输入', { type: 'error' });
    fanDrawCaptcha(canvas);
    input.value = '';
    return false;
  }
  fanClearInvalid(input);
  return true;
}

/* ---------- 验证码倒计时 ---------- */
function fanStopCodeTimer() {
  if (fanCodeTimer) {
    clearInterval(fanCodeTimer);
    fanCodeTimer = null;
  }
}

function fanStartCodeCountdown(btn) {
  let left = 60;
  btn.classList.add('is-counting');
  btn.textContent = `${left}s 后重发`;
  fanStopCodeTimer();
  fanCodeTimer = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      fanStopCodeTimer();
      btn.classList.remove('is-counting');
      btn.textContent = '获取验证码';
    } else {
      btn.textContent = `${left}s 后重发`;
    }
  }, 1000);
}

/* ---------- 登录成功 ---------- */
function fanLoginSuccess(name, greeting, token = '') {
  fanStorage.set('fan_user', { name, token, loginTime: new Date().toISOString() });
  fanShowToast(greeting, { type: 'success' });
  window.setTimeout(() => { window.location.href = 'index.html'; }, 800);
}

/* ---------- 表单事件 ---------- */
function fanBindFormEvents(mode) {
  if (mode === 'login') {
    fanSetupCaptcha(document.getElementById('fanLoginCaptchaCanvas'));
    /* 登录子 Tab 切换 */
    document.getElementById('fanLoginTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lt]');
      if (!btn) return;
      const idx = btn.dataset.lt === 'code' ? 0 : 1;
      document.querySelector('.fan-login-tabs .fan-tabs__indicator')
        .style.setProperty('--tab-index', idx);
      document.querySelectorAll('[data-lt]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.getElementById('fanLoginCodeForm').hidden = btn.dataset.lt !== 'code';
      document.getElementById('fanLoginPwdForm').hidden = btn.dataset.lt === 'code';
    });

    /* 发送验证码 */
    document.getElementById('fanCodeBtn').addEventListener('click', () => {
      const phoneInput = document.getElementById('fanLoginPhone');
      const phone = phoneInput.value.trim();
      if (!fanRegex.phone.test(phone)) {
        fanMarkInvalid(phoneInput, '请输入正确的 11 位手机号');
        fanShowToast('手机号格式不正确', { type: 'error' });
        return;
      }
      fanClearInvalid(phoneInput);
      fanShowToast('验证码已发送（演示验证码：123456）', { type: 'info' });
      fanStartCodeCountdown(document.getElementById('fanCodeBtn'));
    });

    /* 验证码登录 */
    document.getElementById('fanLoginCodeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const phoneInput = document.getElementById('fanLoginPhone');
      const codeInput = document.getElementById('fanLoginCode');
      const phone = phoneInput.value.trim();
      const code = codeInput.value.trim();
      let ok = true;
      if (!fanRegex.phone.test(phone)) {
        fanMarkInvalid(phoneInput, '请输入正确的 11 位手机号');
        ok = false;
      } else {
        fanClearInvalid(phoneInput);
      }
      if (!fanRegex.code.test(code)) {
        fanMarkInvalid(codeInput, '验证码为 6 位数字');
        ok = false;
      } else {
        fanClearInvalid(codeInput);
      }
      if (!ok) return;
      if (code !== '123456') {
        fanMarkInvalid(codeInput, '验证码错误（演示验证码：123456）');
        fanShowToast('验证码错误', { type: 'error' });
        return;
      }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '登录中…';
      try {
        const data = await fanLoginAccount({ mode: 'code', account: phone, code });
        fanLoginSuccess(data.name, `欢迎回来，${data.name}`, data.token);
      } catch (err) {
        fanShowToast(err.message || '登录失败', { type: 'error' });
        btn.disabled = false;
        btn.textContent = '登录';
      }
    });

    /* 密码登录 */
    document.getElementById('fanLoginPwdForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const accountInput = document.getElementById('fanLoginAccount');
      const pwdInput = document.getElementById('fanLoginPassword');
      const account = accountInput.value.trim();
      const pwd = pwdInput.value;
      let ok = true;
      if (!fanRegex.phone.test(account) && !fanRegex.email.test(account)) {
        fanMarkInvalid(accountInput, '请输入正确的手机号或邮箱');
        ok = false;
      } else {
        fanClearInvalid(accountInput);
      }
      if (!fanRegex.password.test(pwd)) {
        fanMarkInvalid(pwdInput, '密码为 6-20 位字符');
        ok = false;
      } else {
        fanClearInvalid(pwdInput);
      }
      if (!ok) return;
      if (!fanCheckCaptcha('fanLoginCaptcha', 'fanLoginCaptchaCanvas')) return;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '登录中…';
      try {
        const data = await fanLoginAccount({ mode: 'password', account, password: pwd });
        fanLoginSuccess(data.name, '登录成功，欢迎回来', data.token);
      } catch (err) {
        fanShowToast(err.message || '登录失败', { type: 'error' });
        btn.disabled = false;
        btn.textContent = '登录';
      }
    });
  } else {
    fanSetupCaptcha(document.getElementById('fanRegCaptchaCanvas'));
    /* 注册 */
    document.getElementById('fanRegisterForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('fanRegName');
      const accountInput = document.getElementById('fanRegAccount');
      const pwdInput = document.getElementById('fanRegPassword');
      const confirmInput = document.getElementById('fanRegConfirm');
      const agreeInput = document.getElementById('fanRegAgree');
      const name = nameInput.value.trim();
      const account = accountInput.value.trim();
      const pwd = pwdInput.value;
      const confirm = confirmInput.value;
      let ok = true;

      if (!fanRegex.name.test(name)) {
        fanMarkInvalid(nameInput, '用户名需为 2-12 位中英文、数字或下划线');
        ok = false;
      } else {
        fanClearInvalid(nameInput);
      }
      if (!fanRegex.phone.test(account) && !fanRegex.email.test(account)) {
        fanMarkInvalid(accountInput, '请输入正确的手机号或邮箱');
        ok = false;
      } else {
        fanClearInvalid(accountInput);
      }
      if (!fanRegex.password.test(pwd)) {
        fanMarkInvalid(pwdInput, '密码为 6-20 位字符');
        ok = false;
      } else {
        fanClearInvalid(pwdInput);
      }
      if (confirm !== pwd || !fanRegex.password.test(confirm)) {
        fanMarkInvalid(confirmInput, '两次输入的密码不一致');
        ok = false;
      } else {
        fanClearInvalid(confirmInput);
      }
      if (!agreeInput.checked) {
        fanShowToast('请先阅读并同意《用户协议》', { type: 'error' });
        ok = false;
      }
      if (!ok) return;
      if (!fanCheckCaptcha('fanRegCaptcha', 'fanRegCaptchaCanvas')) return;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '注册中…';
      try {
        const data = await fanRegisterAccount({ name, account, password: pwd });
        fanLoginSuccess(data.name, `注册成功，欢迎加入彧，${data.name}`, data.token);
      } catch (err) {
        fanShowToast(err.message || '注册失败', { type: 'error' });
        btn.disabled = false;
        btn.textContent = '注册并登录';
      }
    });
  }

  /* 协议查看 */
  fanFormWrap.querySelector('[data-act="agreement"]')?.addEventListener('click', () => {
    fanShowModal({
      title: '用户协议',
      content: `
        <div style="font-size:13px;line-height:1.9;color:var(--fan-text-2);text-align:left">
          <p>1. 本应用为《高级网页设计 I》课程演示项目，仅用于学习交流；</p>
          <p>2. 请友善发言，尊重他人，共同维护社区氛围；</p>
          <p>3. 您的登录信息与发布内容仅保存在本地浏览器，不会上传网络；</p>
          <p>4. 本项目由 24002120314 樊博 独立开发。</p>
        </div>`,
      showCancel: false,
      confirmText: '我知道了',
    });
  });

  /* 输入即清除错误态 */
  fanFormWrap.querySelectorAll('.fan-input').forEach((input) => {
    input.addEventListener('input', () => fanClearInvalid(input));
  });
}

/* ---------- 启动：register.html 或 ?mode=register 直接进入注册 ---------- */
const fanInitialMode = (location.pathname.endsWith('register.html') || fanGetQueryParam('mode') === 'register')
  ? 'register'
  : 'login';
if (fanInitialMode === 'register') {
  const seg = document.getElementById('fanAuthSegment');
  seg.classList.add('is-second');
  seg.querySelectorAll('[data-seg]').forEach((b) => {
    const active = b.dataset.seg === 'register';
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
}
fanSwitchForm(fanInitialMode);
