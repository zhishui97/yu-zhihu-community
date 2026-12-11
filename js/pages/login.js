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
const REGEX = {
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
      <div class="fan-segment" id="authSegment" role="tablist" aria-label="登录或注册">
        <button type="button" class="fan-segment__item is-active" data-seg="login" role="tab" aria-selected="true">登录</button>
        <button type="button" class="fan-segment__item" data-seg="register" role="tab" aria-selected="false">注册</button>
        <span class="fan-segment__thumb" aria-hidden="true"></span>
      </div>
      <div id="authForm"></div>
    </div>
    <button type="button" class="fan-btn fan-btn--ghost fan-login__guest" data-goto="index.html">随便逛逛（游客模式）</button>
    <p class="fan-login__foot">登录即代表同意《用户协议》与《隐私政策》</p>
  </div>`;

const formWrap = document.getElementById('authForm');
let codeTimer = null;

/* ---------- 表单渲染 ---------- */
function renderLoginForm() {
  return `
  <div class="fan-tabs fan-login-tabs" id="loginTabs" role="tablist" aria-label="登录方式">
    <button type="button" class="fan-tabs__item is-active" data-lt="code" role="tab" aria-selected="true">验证码登录</button>
    <button type="button" class="fan-tabs__item" data-lt="password" role="tab" aria-selected="false">密码登录</button>
    <span class="fan-tabs__indicator" style="--tab-count:2;--tab-index:0" aria-hidden="true"></span>
  </div>
  <form id="loginCodeForm" novalidate>
    <div class="fan-field">
      <label class="fan-field__label" for="loginPhone">手机号</label>
      <input type="tel" id="loginPhone" class="fan-input" inputmode="numeric" maxlength="11" placeholder="请输入 11 位手机号" autocomplete="tel">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="loginCode">验证码</label>
      <div class="fan-code-row">
        <input type="text" id="loginCode" class="fan-input" inputmode="numeric" maxlength="6" placeholder="6 位验证码" autocomplete="one-time-code">
        <button type="button" class="fan-btn fan-btn--soft" id="codeBtn" data-act="send-code">获取验证码</button>
      </div>
    </div>
    <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">登录</button>
  </form>
  <form id="loginPwdForm" hidden novalidate>
    <div class="fan-field">
      <label class="fan-field__label" for="fanLoginAccount">手机号 / 邮箱</label>
      <input type="text" id="fanLoginAccount" class="fan-input" maxlength="40" placeholder="请输入手机号或邮箱" autocomplete="username">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="loginPassword">密码</label>
      <input type="password" id="loginPassword" class="fan-input" maxlength="20" placeholder="6-20 位密码" autocomplete="current-password">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="loginCaptcha">图形验证码</label>
      <div class="fan-captcha-row">
        <input type="text" id="loginCaptcha" class="fan-input" maxlength="4" placeholder="4 位字符" autocomplete="off">
        <canvas class="fan-captcha-canvas" id="loginCaptchaCanvas" width="96" height="38" data-captcha title="点击刷新验证码"></canvas>
      </div>
    </div>
    <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">登录</button>
  </form>`;
}

function renderRegisterForm() {
  return `
  <form id="registerForm" novalidate>
    <div class="fan-field">
      <label class="fan-field__label" for="regName">用户名</label>
      <input type="text" id="regName" class="fan-input" maxlength="12" placeholder="2-12 位中英文、数字或下划线" autocomplete="username">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="regAccount">手机号 / 邮箱</label>
      <input type="text" id="regAccount" class="fan-input" maxlength="40" placeholder="请输入手机号或邮箱">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="regPassword">密码</label>
      <input type="password" id="regPassword" class="fan-input" maxlength="20" placeholder="6-20 位密码" autocomplete="new-password">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="regConfirm">确认密码</label>
      <input type="password" id="regConfirm" class="fan-input" maxlength="20" placeholder="请再次输入密码" autocomplete="new-password">
    </div>
    <div class="fan-field">
      <label class="fan-field__label" for="regCaptcha">图形验证码</label>
      <div class="fan-captcha-row">
        <input type="text" id="regCaptcha" class="fan-input" maxlength="4" placeholder="4 位字符" autocomplete="off">
        <canvas class="fan-captcha-canvas" id="regCaptchaCanvas" width="96" height="38" data-captcha title="点击刷新验证码"></canvas>
      </div>
    </div>
    <div class="fan-agree">
      <label class="fan-checkbox">
        <input type="checkbox" id="regAgree">
        <span class="fan-checkbox__box">${fanSvgOf('check', 'fan-icon')}</span>
      </label>
      <span>我已阅读并同意<button type="button" class="fan-agree__link" data-act="agreement">《用户协议》</button></span>
    </div>
    <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">注册并登录</button>
  </form>`;
}

function switchForm(mode) {
  stopCodeTimer();
  formWrap.innerHTML = mode === 'login' ? renderLoginForm() : renderRegisterForm();
  bindFormEvents(mode);
}

/* ---------- 登录 / 注册切换 ---------- */
document.getElementById('authSegment').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-seg]');
  if (!btn || btn.classList.contains('is-active')) return;
  const isSecond = btn.dataset.seg === 'register';
  const seg = document.getElementById('authSegment');
  seg.classList.toggle('is-second', isSecond);
  seg.querySelectorAll('[data-seg]').forEach((b) => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  switchForm(btn.dataset.seg);
});

/* ---------- 通用校验辅助 ---------- */
function markInvalid(input, msg) {
  const field = input.closest('.fan-field');
  input.classList.add('fan-input--invalid');
  if (!field.querySelector('.fan-field__error')) {
    const err = document.createElement('p');
    err.className = 'fan-field__error';
    err.textContent = msg;
    field.appendChild(err);
  }
}
function clearInvalid(input) {
  const field = input.closest('.fan-field');
  input.classList.remove('fan-input--invalid');
  field.querySelector('.fan-field__error')?.remove();
}

/* ---------- 图形验证码（canvas） ---------- */
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCaptcha(length = 4) {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
  }
  return out;
}

function drawCaptcha(canvas) {
  if (!canvas) return;
  const code = randomCaptcha();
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

function setupCaptcha(canvas) {
  if (!canvas) return;
  drawCaptcha(canvas);
  canvas.addEventListener('click', () => drawCaptcha(canvas));
}

function checkCaptcha(inputId, canvasId) {
  const input = document.getElementById(inputId);
  const canvas = document.getElementById(canvasId);
  if (!input || !canvas) return true;
  const expected = String(canvas.dataset.code || '').toUpperCase();
  const value = input.value.trim().toUpperCase();
  if (!value || value !== expected) {
    markInvalid(input, '图形验证码错误');
    fanShowToast('图形验证码错误，请重新输入', { type: 'error' });
    drawCaptcha(canvas);
    input.value = '';
    return false;
  }
  clearInvalid(input);
  return true;
}

/* ---------- 验证码倒计时 ---------- */
function stopCodeTimer() {
  if (codeTimer) {
    clearInterval(codeTimer);
    codeTimer = null;
  }
}

function startCodeCountdown(btn) {
  let left = 60;
  btn.classList.add('is-counting');
  btn.textContent = `${left}s 后重发`;
  stopCodeTimer();
  codeTimer = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      stopCodeTimer();
      btn.classList.remove('is-counting');
      btn.textContent = '获取验证码';
    } else {
      btn.textContent = `${left}s 后重发`;
    }
  }, 1000);
}

/* ---------- 登录成功 ---------- */
function loginSuccess(name, greeting, token = '') {
  fanStorage.set('fan_user', { name, token, loginTime: new Date().toISOString() });
  fanShowToast(greeting, { type: 'success' });
  window.setTimeout(() => { window.location.href = 'index.html'; }, 800);
}

/* ---------- 表单事件 ---------- */
function bindFormEvents(mode) {
  if (mode === 'login') {
    setupCaptcha(document.getElementById('loginCaptchaCanvas'));
    /* 登录子 Tab 切换 */
    document.getElementById('loginTabs').addEventListener('click', (e) => {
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
      document.getElementById('loginCodeForm').hidden = btn.dataset.lt !== 'code';
      document.getElementById('loginPwdForm').hidden = btn.dataset.lt === 'code';
    });

    /* 发送验证码 */
    document.getElementById('codeBtn').addEventListener('click', () => {
      const phoneInput = document.getElementById('loginPhone');
      const phone = phoneInput.value.trim();
      if (!REGEX.phone.test(phone)) {
        markInvalid(phoneInput, '请输入正确的 11 位手机号');
        fanShowToast('手机号格式不正确', { type: 'error' });
        return;
      }
      clearInvalid(phoneInput);
      fanShowToast('验证码已发送（演示验证码：123456）', { type: 'info' });
      startCodeCountdown(document.getElementById('codeBtn'));
    });

    /* 验证码登录 */
    document.getElementById('loginCodeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const phoneInput = document.getElementById('loginPhone');
      const codeInput = document.getElementById('loginCode');
      const phone = phoneInput.value.trim();
      const code = codeInput.value.trim();
      let ok = true;
      if (!REGEX.phone.test(phone)) {
        markInvalid(phoneInput, '请输入正确的 11 位手机号');
        ok = false;
      } else {
        clearInvalid(phoneInput);
      }
      if (!REGEX.code.test(code)) {
        markInvalid(codeInput, '验证码为 6 位数字');
        ok = false;
      } else {
        clearInvalid(codeInput);
      }
      if (!ok) return;
      if (code !== '123456') {
        markInvalid(codeInput, '验证码错误（演示验证码：123456）');
        fanShowToast('验证码错误', { type: 'error' });
        return;
      }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '登录中…';
      try {
        const data = await fanLoginAccount({ mode: 'code', account: phone, code });
        loginSuccess(data.name, `欢迎回来，${data.name}`, data.token);
      } catch (err) {
        fanShowToast(err.message || '登录失败', { type: 'error' });
        btn.disabled = false;
        btn.textContent = '登录';
      }
    });

    /* 密码登录 */
    document.getElementById('loginPwdForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const accountInput = document.getElementById('fanLoginAccount');
      const pwdInput = document.getElementById('loginPassword');
      const account = accountInput.value.trim();
      const pwd = pwdInput.value;
      let ok = true;
      if (!REGEX.phone.test(account) && !REGEX.email.test(account)) {
        markInvalid(accountInput, '请输入正确的手机号或邮箱');
        ok = false;
      } else {
        clearInvalid(accountInput);
      }
      if (!REGEX.password.test(pwd)) {
        markInvalid(pwdInput, '密码为 6-20 位字符');
        ok = false;
      } else {
        clearInvalid(pwdInput);
      }
      if (!ok) return;
      if (!checkCaptcha('loginCaptcha', 'loginCaptchaCanvas')) return;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '登录中…';
      try {
        const data = await fanLoginAccount({ mode: 'password', account, password: pwd });
        loginSuccess(data.name, '登录成功，欢迎回来', data.token);
      } catch (err) {
        fanShowToast(err.message || '登录失败', { type: 'error' });
        btn.disabled = false;
        btn.textContent = '登录';
      }
    });
  } else {
    setupCaptcha(document.getElementById('regCaptchaCanvas'));
    /* 注册 */
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('regName');
      const accountInput = document.getElementById('regAccount');
      const pwdInput = document.getElementById('regPassword');
      const confirmInput = document.getElementById('regConfirm');
      const agreeInput = document.getElementById('regAgree');
      const name = nameInput.value.trim();
      const account = accountInput.value.trim();
      const pwd = pwdInput.value;
      const confirm = confirmInput.value;
      let ok = true;

      if (!REGEX.name.test(name)) {
        markInvalid(nameInput, '用户名需为 2-12 位中英文、数字或下划线');
        ok = false;
      } else {
        clearInvalid(nameInput);
      }
      if (!REGEX.phone.test(account) && !REGEX.email.test(account)) {
        markInvalid(accountInput, '请输入正确的手机号或邮箱');
        ok = false;
      } else {
        clearInvalid(accountInput);
      }
      if (!REGEX.password.test(pwd)) {
        markInvalid(pwdInput, '密码为 6-20 位字符');
        ok = false;
      } else {
        clearInvalid(pwdInput);
      }
      if (confirm !== pwd || !REGEX.password.test(confirm)) {
        markInvalid(confirmInput, '两次输入的密码不一致');
        ok = false;
      } else {
        clearInvalid(confirmInput);
      }
      if (!agreeInput.checked) {
        fanShowToast('请先阅读并同意《用户协议》', { type: 'error' });
        ok = false;
      }
      if (!ok) return;
      if (!checkCaptcha('regCaptcha', 'regCaptchaCanvas')) return;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '注册中…';
      try {
        const data = await fanRegisterAccount({ name, account, password: pwd });
        loginSuccess(data.name, `注册成功，欢迎加入彧，${data.name}`, data.token);
      } catch (err) {
        fanShowToast(err.message || '注册失败', { type: 'error' });
        btn.disabled = false;
        btn.textContent = '注册并登录';
      }
    });
  }

  /* 协议查看 */
  formWrap.querySelector('[data-act="agreement"]')?.addEventListener('click', () => {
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
  formWrap.querySelectorAll('.fan-input').forEach((input) => {
    input.addEventListener('input', () => clearInvalid(input));
  });
}

/* ---------- 启动：register.html 或 ?mode=register 直接进入注册 ---------- */
const initialMode = (location.pathname.endsWith('register.html') || fanGetQueryParam('mode') === 'register')
  ? 'register'
  : 'login';
if (initialMode === 'register') {
  const seg = document.getElementById('authSegment');
  seg.classList.add('is-second');
  seg.querySelectorAll('[data-seg]').forEach((b) => {
    const active = b.dataset.seg === 'register';
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
}
switchForm(initialMode);
