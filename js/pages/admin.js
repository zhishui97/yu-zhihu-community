/* 24002120314 樊博 · 2026-12-04 · 后台管理页面（PC 端） */
/* ============================================================
   彧（yù）· 后台管理页（PC 端控制台）
   管理员登录/注册 / token 拦截 /
   问题·回答·用户三实体 CRUD + 搜索 + 分页 /
   仪表盘统计 + Canvas 图表
   ============================================================ */

import {
  fanSvgOf,
  fanAvatar,
  fanShowModal,
  fanShowToast,
} from '../components.js';
import { fanFormatNumber, fanFormatTime, fanEscapeHtml, fanGetQueryParam } from '../utils.js';
import {
  fanGetAdminSession,
  fanAdminLogin,
  fanAdminRegister,
  fanAdminLogout,
  fanAdminStats,
  fanAdminList,
  fanAdminCreate,
  fanAdminUpdate,
  fanAdminDelete,
} from '../adminApi.js';

/* ---------- 页面骨架：侧栏 + 顶栏 + 内容区 ---------- */
const shell = document.getElementById('fan-admin-shell');
const sideEl = document.getElementById('fan-admin-side');
const topEl = document.getElementById('fan-admin-top');
const main = document.getElementById('fan-main');

let fanSession = fanGetAdminSession();
let fanSearchTimer = null;
const fanState = {
  tab: 'dashboard',
  stats: null,
  entities: {
    questions: { page: 1, keyword: '', result: null, loading: false },
    answers: { page: 1, keyword: '', result: null, loading: false },
    users: { page: 1, keyword: '', result: null, loading: false },
  },
};

const fanTabs = [
  { key: 'dashboard', label: '数据概览', icon: 'activity', desc: '统计卡片与近 7 天内容增长' },
  { key: 'questions', label: '问题管理', icon: 'question', desc: '提问内容搜索、分页与增删改' },
  { key: 'answers', label: '回答管理', icon: 'comment', desc: '回答内容搜索、分页与增删改' },
  { key: 'users', label: '用户管理', icon: 'users', desc: '社区用户状态与资料维护' },
];
const fanInitialTab = fanGetQueryParam('tab');
if (fanTabs.some((t) => t.key === fanInitialTab)) fanState.tab = fanInitialTab;

const fanMeta = {
  questions: {
    label: '问题管理',
    singular: '问题',
    search: '搜索标题、分类或作者',
    fields: [
      { key: 'title', label: '问题标题', type: 'text', required: true, maxlength: 80, placeholder: '请输入问题标题' },
      { key: 'category', label: '分类', type: 'text', maxlength: 20, placeholder: '如：生活 / 科学' },
      { key: 'author', label: '作者', type: 'text', maxlength: 20, placeholder: '作者昵称' },
      { key: 'excerpt', label: '列表摘要', type: 'textarea', rows: 3, maxlength: 200 },
      { key: 'detail', label: '问题详情', type: 'textarea', rows: 4, maxlength: 1000 },
      { key: 'likes', label: '赞同数', type: 'number', min: 0, default: 0 },
      { key: 'comments', label: '评论数', type: 'number', min: 0, default: 0 },
      { key: 'status', label: '状态', type: 'select', options: [['published', '已发布'], ['pending', '待审核']] },
    ],
  },
  answers: {
    label: '回答管理',
    singular: '回答',
    search: '搜索所属问题、作者或内容',
    fields: [
      { key: 'questionTitle', label: '所属问题', type: 'text', required: true, maxlength: 80, placeholder: '回答对应的提问' },
      { key: 'author', label: '作者', type: 'text', maxlength: 20, placeholder: '作者昵称' },
      { key: 'excerpt', label: '列表摘要', type: 'textarea', rows: 3, maxlength: 200 },
      { key: 'content', label: '回答全文', type: 'textarea', rows: 6, maxlength: 4000 },
      { key: 'likes', label: '赞同数', type: 'number', min: 0, default: 0 },
      { key: 'status', label: '状态', type: 'select', options: [['published', '已发布'], ['pending', '待审核']] },
    ],
  },
  users: {
    label: '用户管理',
    singular: '用户',
    search: '搜索昵称、简介或状态',
    fields: [
      { key: 'name', label: '昵称', type: 'text', required: true, maxlength: 20, placeholder: '用户昵称' },
      { key: 'bio', label: '简介', type: 'textarea', rows: 3, maxlength: 120 },
      { key: 'posts', label: '发布数', type: 'number', min: 0, default: 0 },
      { key: 'followers', label: '粉丝数', type: 'number', min: 0, default: 0 },
      { key: 'status', label: '状态', type: 'select', options: [['normal', '正常'], ['banned', '已封禁']] },
    ],
  },
};

const fanStatusText = { published: '已发布', pending: '待审核', normal: '正常', banned: '已封禁' };
const fanStatusClass = { published: 'ok', pending: 'warn', normal: 'ok', banned: 'bad' };
const fanColumns = {
  questions: ['问题', '分类', '作者', '状态', '数据', '发布时间', '操作'],
  answers: ['回答', '作者', '状态', '赞同', '发布时间', '操作'],
  users: ['用户', '用户 ID', '状态', '内容 / 粉丝', '注册时间', '操作'],
};

/* ============================================================
   一、登录 / 注册
   ============================================================ */
function fanShowGate(message = '') {
  fanSession = null;
  shell.classList.add('fan-admin-shell--auth');
  sideEl.innerHTML = '';
  topEl.innerHTML = '';
  main.innerHTML = `
    <section class="fan-admin-auth">
      <div class="fan-admin-auth__brand">
        <a class="fan-admin-auth__logo" href="index.html" aria-label="返回前台首页">${fanSvgOf('shield')}</a>
        <p class="fan-admin-auth__eyebrow">YU · ADMIN CONSOLE</p>
        <h1>彧 · 后台管理系统</h1>
        <p class="fan-admin-auth__lead">内容与用户管理平台 · Node.js + SQLite 路径 A 后端</p>
        <ul class="fan-admin-auth__points">
          <li>${fanSvgOf('activity')}<span><b>数据概览</b>统计卡片与近 7 天内容增长 Canvas 图表</span></li>
          <li>${fanSvgOf('doc')}<span><b>内容管理</b>问题、回答、用户三实体增删改查、搜索与分页</span></li>
          <li>${fanSvgOf('shield')}<span><b>安全鉴权</b>Token 登录态校验与 SHA-256 密码哈希存储</span></li>
        </ul>
        <p class="fan-admin-auth__foot">24002120314 樊博 · 高级网页设计 I 三级项目</p>
      </div>
      <div class="fan-admin-auth__card">
        <h2>管理员入口</h2>
        <p class="fan-admin-auth__sub">登录或注册管理员账号，进入 PC 端管理后台</p>
        <div class="fan-admin-auth__tabs" role="tablist" aria-label="管理员登录或注册">
          <button type="button" class="is-active" data-auth-tab="login">登录</button>
          <button type="button" data-auth-tab="register">注册</button>
        </div>
        <form class="fan-admin-auth__form" id="fanAdminLoginForm" novalidate>
          <label class="fan-admin-field">
            <span>管理员账号</span>
            <input class="fan-input" id="fanAdminAccount" type="text" value="admin" autocomplete="username" maxlength="20">
          </label>
          <label class="fan-admin-field">
            <span>密码</span>
            <input class="fan-input" id="fanAdminPassword" type="password" value="123456" autocomplete="current-password" maxlength="20">
          </label>
          <p class="fan-admin-auth__error" id="fanAdminAuthError" ${message ? '' : 'hidden'}>${fanEscapeHtml(message)}</p>
          <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">登录后台</button>
          <p class="fan-admin-auth__hint">演示账号：<b>admin</b> / <b>123456</b></p>
        </form>
        <form class="fan-admin-auth__form" id="fanAdminRegisterForm" novalidate hidden>
          <label class="fan-admin-field">
            <span>管理员账号</span>
            <input class="fan-input" id="fanAdminRegAccount" type="text" placeholder="3-20 个字符" autocomplete="username" maxlength="20">
          </label>
          <label class="fan-admin-field">
            <span>密码</span>
            <input class="fan-input" id="fanAdminRegPassword" type="password" placeholder="6-20 个字符" autocomplete="new-password" maxlength="20">
          </label>
          <label class="fan-admin-field">
            <span>确认密码</span>
            <input class="fan-input" id="fanAdminRegConfirm" type="password" placeholder="再次输入密码" autocomplete="new-password" maxlength="20">
          </label>
          <p class="fan-admin-auth__error" id="fanAdminRegError" hidden></p>
          <button type="submit" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg">注册并登录</button>
        </form>
        <p class="fan-admin-auth__back"><a href="index.html">${fanSvgOf('chevronLeft')}返回前台首页</a></p>
      </div>
    </section>`;
  fanBindAuth();
}

function fanAuthError(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.hidden = !message;
  el.textContent = message || '';
  el.classList.remove('is-shake');
  if (message) {
    void el.offsetWidth;
    el.classList.add('is-shake');
  }
}

function fanBindAuth() {
  const tabs = main.querySelectorAll('[data-auth-tab]');
  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.authTab;
      tabs.forEach((b) => b.classList.toggle('is-active', b === btn));
      main.querySelector('#fanAdminLoginForm').hidden = mode !== 'login';
      main.querySelector('#fanAdminRegisterForm').hidden = mode !== 'register';
      fanAuthError('fanAdminAuthError', '');
      fanAuthError('fanAdminRegError', '');
    });
  });

  const loginForm = document.getElementById('fanAdminLoginForm');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = loginForm.querySelector('button[type="submit"]');
    const account = document.getElementById('fanAdminAccount').value.trim();
    const password = document.getElementById('fanAdminPassword').value;
    btn.disabled = true;
    btn.textContent = '登录中…';
    try {
      await fanAdminLogin(account, password);
      fanSession = fanGetAdminSession();
      fanShowToast('登录成功，欢迎回来', { type: 'success' });
      fanRenderAdmin();
    } catch (err) {
      fanAuthError('fanAdminAuthError', err.message || '登录失败');
      btn.disabled = false;
      btn.textContent = '登录后台';
    }
  });

  const regForm = document.getElementById('fanAdminRegisterForm');
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = regForm.querySelector('button[type="submit"]');
    const account = document.getElementById('fanAdminRegAccount').value.trim();
    const password = document.getElementById('fanAdminRegPassword').value;
    const confirm = document.getElementById('fanAdminRegConfirm').value;
    if (password !== confirm) {
      fanAuthError('fanAdminRegError', '两次输入的密码不一致');
      return;
    }
    btn.disabled = true;
    btn.textContent = '注册中…';
    try {
      await fanAdminRegister(account, password);
      fanSession = fanGetAdminSession();
      fanShowToast('注册成功，已自动登录', { type: 'success' });
      fanRenderAdmin();
    } catch (err) {
      fanAuthError('fanAdminRegError', err.message || '注册失败');
      btn.disabled = false;
      btn.textContent = '注册并登录';
    }
  });
}

/* ============================================================
   二、后台主体框架：侧栏 / 顶栏 / 内容
   ============================================================ */
function fanTabMeta(key) {
  return fanTabs.find((t) => t.key === key) || fanTabs[0];
}

function fanRenderSide() {
  const username = fanSession?.username || 'admin';
  sideEl.innerHTML = `
    <a class="fan-admin-brand" href="index.html">
      <span class="fan-admin-brand__logo">${fanSvgOf('shield')}</span>
      <span class="fan-admin-brand__text">
        <b>彧 · 管理后台</b>
        <small>YU ADMIN CONSOLE</small>
      </span>
    </a>
    <nav class="fan-admin-nav" aria-label="后台栏目">
      <p class="fan-admin-nav__label">工作台</p>
      ${fanTabs.map((t) => `
        <button type="button" class="fan-admin-nav__item${t.key === fanState.tab ? ' is-active' : ''}" data-admin-tab="${t.key}">
          <span class="fan-admin-nav__icon">${fanSvgOf(t.icon)}</span>
          <span class="fan-admin-nav__text">${t.label}</span>
        </button>`).join('')}
    </nav>
    <div class="fan-admin-side__foot">
      <div class="fan-admin-user">
        ${fanAvatar(username, 7, 36, 'fan-admin-user__avatar')}
        <div class="fan-admin-user__meta">
          <b>${fanEscapeHtml(username)}</b>
          <span>超级管理员</span>
        </div>
      </div>
      <a class="fan-admin-side__link" href="index.html" target="_blank" rel="noopener">${fanSvgOf('arrowUpRight')}<span>查看前台网站</span></a>
      <button type="button" class="fan-admin-side__logout" data-act="logout">${fanSvgOf('logout')}<span>退出登录</span></button>
    </div>`;
}

function fanRenderTop() {
  const meta = fanTabMeta(fanState.tab);
  topEl.innerHTML = `
    <div class="fan-admin-top__title">
      <h1>${meta.label}</h1>
      <p>后台管理 <span>/</span> ${meta.label}</p>
    </div>
    <div class="fan-admin-top__actions">
      <button type="button" class="fan-admin-top__btn" data-act="refresh">${fanSvgOf('refresh')}<span>刷新数据</span></button>
    </div>`;
}

function fanRenderAdmin() {
  fanSession = fanGetAdminSession();
  if (!fanSession) {
    fanShowGate('登录已过期，请重新登录');
    return;
  }
  shell.classList.remove('fan-admin-shell--auth');
  fanRenderSide();
  fanRenderTop();
  main.innerHTML = '<section class="fan-admin-view" id="fanAdminView"></section>';
  fanRenderView();
}

function fanRenderView() {
  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.adminTab === fanState.tab);
  });
  if (topEl) fanRenderTop();
  const view = document.getElementById('fanAdminView');
  if (!view) return;
  if (fanState.tab === 'dashboard') fanRenderDashboard(view);
  else fanRenderEntityView(fanState.tab);
}

function fanSwitchTab(tab) {
  if (!fanTabs.some((t) => t.key === tab)) return;
  fanState.tab = tab;
  fanRenderView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================================================
   三、仪表盘 + Canvas 图表
   ============================================================ */
function fanRenderDashboard(view) {
  const skeleton = `
    <div class="fan-admin-stat fan-admin-stat--skeleton">
      <span class="fan-skeleton" style="width:46%;height:12px;display:block"></span>
      <span class="fan-skeleton" style="width:36%;height:28px;display:block;margin-top:14px"></span>
      <span class="fan-skeleton" style="width:58%;height:11px;display:block;margin-top:10px"></span>
    </div>`;
  view.innerHTML = `
    <div class="fan-admin-stats" id="fanAdminStats">${skeleton.repeat(4)}</div>
    <div class="fan-admin-dash-grid">
      <section class="fan-admin-chart-card">
        <div class="fan-admin-chart-head">
          <div>
            <h2>近 7 天内容增长</h2>
            <p>每日新增问题与回答数量</p>
          </div>
          <div class="fan-admin-legend">
            <span><i class="is-q"></i>问题</span>
            <span><i class="is-a"></i>回答</span>
          </div>
        </div>
        <div class="fan-admin-chart-wrap"><canvas id="fanAdminChart" height="260"></canvas></div>
        <p class="fan-admin-chart-note">图表数据来自统计接口 /api/admin/stats，会随新增、编辑、删除实时变化</p>
      </section>
      <aside class="fan-admin-dash-side">
        <section class="fan-admin-info-card">
          <h2>快捷操作</h2>
          <div class="fan-admin-quick">
            ${fanTabs.filter((t) => t.key !== 'dashboard').map((t) => `
              <button type="button" class="fan-admin-quick__item" data-admin-tab="${t.key}">
                <span class="fan-admin-quick__icon">${fanSvgOf(t.icon)}</span>
                <span class="fan-admin-quick__text"><b>${t.label}</b><small>${t.desc}</small></span>
                ${fanSvgOf('chevronRight')}
              </button>`).join('')}
          </div>
        </section>
        <section class="fan-admin-info-card">
          <h2>系统信息</h2>
          <ul class="fan-admin-info-list">
            <li><span>数据存储</span><b>SQLite · data/yu.db</b></li>
            <li><span>接口前缀</span><b>/api/admin</b></li>
            <li><span>当前管理员</span><b>${fanEscapeHtml(fanSession?.username || 'admin')}</b></li>
          </ul>
          <p class="fan-admin-info-tip">${fanSvgOf('info')} 后台数据保存在 Node + SQLite 的 data/yu.db，修改会同步到前台接口。</p>
        </section>
      </aside>
    </div>`;
  fanLoadStats();
}

async function fanLoadStats() {
  try {
    const stats = await fanAdminStats();
    fanState.stats = stats;
    fanRenderStats(stats);
    requestAnimationFrame(() => fanDrawChart(stats.trend, true));
  } catch (err) {
    if (fanHandleAuthError(err)) return;
    const statsEl = document.getElementById('fanAdminStats');
    if (statsEl) statsEl.innerHTML = `<p class="fan-admin-error">统计加载失败：${fanEscapeHtml(err.message)}</p>`;
  }
}

function fanRenderStats(stats) {
  const el = document.getElementById('fanAdminStats');
  if (!el) return;
  const cards = [
    { label: '问题总数', value: stats.totals.questions, hint: '内容池', icon: 'question' },
    { label: '回答总数', value: stats.totals.answers, hint: '社区回答', icon: 'comment' },
    { label: '用户总数', value: stats.totals.users, hint: '注册用户', icon: 'users' },
    { label: '待审核内容', value: stats.totals.pending, hint: '待处理', warn: stats.totals.pending > 0, icon: 'clock' },
  ];
  el.innerHTML = cards.map((c) => `
    <article class="fan-admin-stat${c.warn ? ' is-warn' : ''}">
      <div class="fan-admin-stat__top">
        <p class="fan-admin-stat__label">${c.label}</p>
        <span class="fan-admin-stat__icon">${fanSvgOf(c.icon)}</span>
      </div>
      <p class="fan-admin-stat__value">${fanFormatNumber(c.value)}</p>
      <p class="fan-admin-stat__hint">${c.hint}</p>
    </article>`).join('');
}

function fanRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fanDrawChart(trend, animate = true) {
  const canvas = document.getElementById('fanAdminChart');
  if (!canvas || !trend || !trend.length) return;
  const cssWidth = canvas.clientWidth || 600;
  const cssHeight = 260;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const w = Math.max(10, cssWidth - padL - padR);
  const h = Math.max(10, cssHeight - padT - padB);
  const max = Math.max(1, ...trend.map((d) => Math.max(d.questions, d.answers)));
  const grid = 4;
  const font = '12px -apple-system, BlinkMacSystemFont, "Microsoft YaHei", sans-serif';

  function paint(progress) {
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let i = 0; i <= grid; i++) {
      const y = padT + (h * i) / grid;
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + w, y);
      ctx.stroke();
      const labelVal = max * (1 - i / grid);
      ctx.fillStyle = '#7e828d';
      ctx.fillText(Number.isInteger(labelVal) ? String(labelVal) : labelVal.toFixed(1), padL - 8, y);
    }
    const slot = w / trend.length;
    const barW = Math.min(14, Math.max(6, slot / 5));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    trend.forEach((d, i) => {
      const cx = padL + slot * (i + 0.5);
      const qh = (d.questions / max) * h * progress;
      const ah = (d.answers / max) * h * progress;
      ctx.fillStyle = '#558eff';
      fanRoundedRect(ctx, cx - barW - 1.5, padT + h - qh, barW, qh, 3);
      ctx.fill();
      ctx.fillStyle = '#b79cff';
      fanRoundedRect(ctx, cx + 1.5, padT + h - ah, barW, ah, 3);
      ctx.fill();
      ctx.fillStyle = '#7e828d';
      ctx.fillText(d.label, cx, padT + h + 7);
    });
  }

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!animate || reduce) {
    paint(1);
    return;
  }
  const start = performance.now();
  function frame(t) {
    const p = Math.min(1, (t - start) / 600);
    const eased = 1 - Math.pow(1 - p, 3);
    paint(eased);
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ============================================================
   四、三实体：列表 / 搜索 / 分页 / 增删改
   ============================================================ */
function fanTableHeadHTML(entity) {
  const cols = fanColumns[entity];
  return cols.map((c) => `<span role="columnheader">${c}</span>`).join('');
}

function fanRowActionsHTML(entity, item) {
  return `
    <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="admin-edit" data-entity="${entity}" data-id="${fanEscapeHtml(item.id)}">编辑</button>
    <button type="button" class="fan-btn fan-btn--sm fan-btn--danger-outline" data-act="admin-delete" data-entity="${entity}" data-id="${fanEscapeHtml(item.id)}">删除</button>`;
}

function fanRenderEntityView(entity) {
  const meta = fanMeta[entity];
  const es = fanState.entities[entity];
  const view = document.getElementById('fanAdminView');
  if (!view) return;
  view.innerHTML = `
    <section class="fan-admin-panel">
      <div class="fan-admin-toolbar">
        <div class="fan-admin-toolbar__head">
          <div>
            <h2>${meta.label}</h2>
            <p data-admin-count>正在加载…</p>
          </div>
          <div class="fan-admin-toolbar__actions">
            <label class="fan-admin-search">
              ${fanSvgOf('search')}
              <input type="search" data-admin-search data-entity="${entity}" value="${fanEscapeHtml(es.keyword)}"
                placeholder="${meta.search}" aria-label="${meta.search}" autocomplete="off">
            </label>
            <button type="button" class="fan-btn fan-btn--primary fan-admin-add" data-act="admin-add" data-entity="${entity}">
              ${fanSvgOf('plus')}<span>新增${meta.singular}</span>
            </button>
          </div>
        </div>
      </div>
      <div class="fan-admin-table" role="table" aria-label="${meta.label}">
        <div class="fan-admin-table__head fan-admin-row fan-admin-row--${entity}" role="row">
          ${fanTableHeadHTML(entity)}
        </div>
        <div class="fan-admin-entity-list" id="fanAdminEntityList" role="rowgroup"></div>
      </div>
      <div class="fan-admin-pager" id="fanAdminPager"></div>
    </section>`;
  fanLoadEntity(entity);
}

async function fanLoadEntity(entity) {
  const es = fanState.entities[entity];
  if (!es) return;
  const listEl = document.getElementById('fanAdminEntityList');
  if (!listEl) return;
  const seq = (es.seq || 0) + 1;
  es.seq = seq;
  es.loading = true;
  const skeletonRow = `
    <div class="fan-admin-row-skeleton">
      <span class="fan-skeleton" style="width:36%;height:14px;display:block"></span>
      <span class="fan-skeleton" style="width:62%;height:12px;display:block;margin-top:10px"></span>
    </div>`;
  listEl.innerHTML = skeletonRow.repeat(5);
  try {
    const result = await fanAdminList(entity, { page: es.page, size: 5, keyword: es.keyword });
    if (fanState.tab !== entity || es.seq !== seq) return;
    es.result = result;
    es.page = result.page;
    es.loading = false;
    fanRenderEntityList(entity);
    fanRenderPager(entity);
    const countEl = document.querySelector('[data-admin-count]');
    if (countEl) countEl.textContent = `共 ${result.total} 条 · 第 ${result.page}/${result.pages} 页`;
  } catch (err) {
    if (es.seq === seq) es.loading = false;
    if (fanState.tab !== entity || es.seq !== seq) return;
    if (fanHandleAuthError(err)) return;
    listEl.innerHTML = `<div class="fan-admin-error">${fanEscapeHtml(err.message)}</div>`;
  }
}

function fanStatusChip(status) {
  return `<span class="fan-admin-status fan-admin-status--${fanStatusClass[status] || 'ok'}">${fanStatusText[status] || fanEscapeHtml(status)}</span>`;
}

function fanRenderEntityList(entity) {
  const es = fanState.entities[entity];
  const listEl = document.getElementById('fanAdminEntityList');
  if (!listEl || !es.result) return;
  const list = es.result.list;
  if (!list.length) {
    listEl.innerHTML = `
      <div class="fan-admin-empty">
        <p>没有找到匹配的内容</p>
        <span>换个关键词，或点击右上角新增一条</span>
      </div>`;
    return;
  }
  if (entity === 'questions') {
    listEl.innerHTML = list.map((item) => `
      <article class="fan-admin-item fan-admin-row fan-admin-row--questions" data-id="${fanEscapeHtml(item.id)}" role="row">
        <div class="fan-admin-cell fan-admin-cell--main">
          <h3 class="fan-admin-item__title">${fanEscapeHtml(item.title)}</h3>
          <p class="fan-admin-item__excerpt">${fanEscapeHtml(item.excerpt || '')}</p>
          <p class="fan-admin-item__id">${fanEscapeHtml(item.id)}</p>
        </div>
        <div class="fan-admin-cell">${fanEscapeHtml(item.category || '未分类')}</div>
        <div class="fan-admin-cell">${fanEscapeHtml(item.author || '匿名')}</div>
        <div class="fan-admin-cell">${fanStatusChip(item.status)}</div>
        <div class="fan-admin-cell fan-admin-cell--muted">${fanFormatNumber(item.likes)} 赞同 · ${fanFormatNumber(item.comments)} 评论</div>
        <div class="fan-admin-cell fan-admin-cell--muted">${fanFormatTime(item.time)}</div>
        <div class="fan-admin-cell fan-admin-cell--actions">${fanRowActionsHTML('questions', item)}</div>
      </article>`).join('');
  } else if (entity === 'answers') {
    listEl.innerHTML = list.map((item) => `
      <article class="fan-admin-item fan-admin-row fan-admin-row--answers" data-id="${fanEscapeHtml(item.id)}" role="row">
        <div class="fan-admin-cell fan-admin-cell--main">
          <h3 class="fan-admin-item__title">${fanEscapeHtml(item.questionTitle || '未关联问题')}</h3>
          <p class="fan-admin-item__excerpt">${fanEscapeHtml(item.excerpt || '')}</p>
          <p class="fan-admin-item__id">${fanEscapeHtml(item.id)}</p>
        </div>
        <div class="fan-admin-cell">${fanEscapeHtml(item.author || '匿名')}</div>
        <div class="fan-admin-cell">${fanStatusChip(item.status)}</div>
        <div class="fan-admin-cell fan-admin-cell--muted">${fanFormatNumber(item.likes)} 赞同</div>
        <div class="fan-admin-cell fan-admin-cell--muted">${fanFormatTime(item.time)}</div>
        <div class="fan-admin-cell fan-admin-cell--actions">${fanRowActionsHTML('answers', item)}</div>
      </article>`).join('');
  } else {
    listEl.innerHTML = list.map((item) => `
      <article class="fan-admin-item fan-admin-row fan-admin-row--users" data-id="${fanEscapeHtml(item.id)}" role="row">
        <div class="fan-admin-cell fan-admin-cell--main fan-admin-user-cell">
          ${fanAvatar(item.name, 0, 36, 'fan-admin-user__avatar')}
          <div class="fan-admin-user-cell__text">
            <h3 class="fan-admin-item__title">${fanEscapeHtml(item.name)}</h3>
            <p class="fan-admin-item__excerpt">${fanEscapeHtml(item.bio || '这个用户还没有简介')}</p>
          </div>
        </div>
        <div class="fan-admin-cell fan-admin-cell--muted">${fanEscapeHtml(item.id)}</div>
        <div class="fan-admin-cell">${fanStatusChip(item.status)}</div>
        <div class="fan-admin-cell fan-admin-cell--muted">${fanFormatNumber(item.posts)} 篇 · ${fanFormatNumber(item.followers)} 粉丝</div>
        <div class="fan-admin-cell fan-admin-cell--muted">${fanEscapeHtml(item.regTime || '—')}</div>
        <div class="fan-admin-cell fan-admin-cell--actions">${fanRowActionsHTML('users', item)}</div>
      </article>`).join('');
  }
}

function fanRenderPager(entity) {
  const es = fanState.entities[entity];
  const pagerEl = document.getElementById('fanAdminPager');
  if (!pagerEl || !es.result) return;
  const { page, pages, total } = es.result;
  pagerEl.innerHTML = `
    <p class="fan-admin-pager__info">共 ${total} 条记录 · 第 ${page} / ${pages} 页</p>
    <div class="fan-admin-pager__btns">
      <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="admin-page" data-entity="${entity}" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>上一页</button>
      <span class="fan-admin-pager__now">${page} / ${pages}</span>
      <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="admin-page" data-entity="${entity}" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>下一页</button>
    </div>`;
}

/* ---------- 表单弹窗 ---------- */
function fanFieldHTML(field, value) {
  const val = value === undefined || value === null ? (field.default ?? '') : value;
  const required = field.required ? '<em>*</em>' : '';
  const full = field.type === 'textarea' || ['title', 'questionTitle', 'name'].includes(field.key) ? ' fan-admin-field--full' : '';
  if (field.type === 'textarea') {
    return `<label class="fan-admin-field${full}"><span>${field.label}${required}</span>
      <textarea class="fan-input fan-textarea" data-field="${field.key}" rows="${field.rows || 3}" maxlength="${field.maxlength || 300}" placeholder="${field.placeholder || ''}">${fanEscapeHtml(val)}</textarea></label>`;
  }
  if (field.type === 'select') {
    return `<label class="fan-admin-field${full}"><span>${field.label}${required}</span>
      <select class="fan-input" data-field="${field.key}">
        ${field.options.map(([v, t]) => `<option value="${v}" ${String(val) === v ? 'selected' : ''}>${t}</option>`).join('')}
      </select></label>`;
  }
  return `<label class="fan-admin-field${full}"><span>${field.label}${required}</span>
    <input class="fan-input" type="${field.type}" data-field="${field.key}" value="${fanEscapeHtml(val)}"
      ${field.min !== undefined ? `min="${field.min}"` : ''} ${field.max !== undefined ? `max="${field.max}"` : ''}
      ${field.maxlength ? `maxlength="${field.maxlength}"` : ''} placeholder="${field.placeholder || ''}"></label>`;
}

function fanOpenEditor(entity, item = null) {
  const meta = fanMeta[entity];
  return new Promise((resolve) => {
    const root = document.getElementById('fan-modal-root');
    const overlay = document.createElement('div');
    overlay.className = 'fan-modal-overlay fan-admin-editor-overlay';
    overlay.innerHTML = `
      <div class="fan-modal fan-admin-editor" role="dialog" aria-modal="true" aria-label="${item ? '编辑' : '新增'}${meta.singular}">
        <div class="fan-admin-editor__head">
          <div>
            <h3 class="fan-modal__title">${item ? '编辑' : '新增'}${meta.singular}</h3>
            <p>${item ? `正在编辑 ${fanEscapeHtml(item.id)}` : '填写以下信息后保存到数据库'}</p>
          </div>
          <button type="button" class="fan-admin-editor__close" data-act="editor-cancel" aria-label="关闭">${fanSvgOf('close')}</button>
        </div>
        <form class="fan-admin-editor__form" id="fanAdminEditorForm" novalidate>
          ${meta.fields.map((f) => fanFieldHTML(f, item ? item[f.key] : undefined)).join('')}
          <p class="fan-admin-editor__error" id="fanAdminEditorError" hidden></p>
          <div class="fan-admin-editor__actions">
            <button type="button" class="fan-btn fan-btn--ghost" data-act="editor-cancel">取消</button>
            <button type="submit" class="fan-btn fan-btn--primary">保存</button>
          </div>
        </form>
      </div>`;
    root.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('is-show'));
    const close = (value) => {
      overlay.classList.remove('is-show');
      setTimeout(() => overlay.remove(), 200);
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey);
        close(null);
      }
    };
    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close(null);
      if (e.target.closest('[data-act="editor-cancel"]')) close(null);
    });
    const form = overlay.querySelector('#fanAdminEditorForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const values = {};
      let missing = '';
      meta.fields.forEach((f) => {
        const el = form.querySelector(`[data-field="${f.key}"]`);
        let v = el ? el.value.trim() : '';
        if (f.type === 'number') v = Number(v) || 0;
        values[f.key] = v;
        if (f.required && !String(v).trim()) missing = f.label;
      });
      if (missing) {
        const err = overlay.querySelector('#fanAdminEditorError');
        err.hidden = false;
        err.textContent = `${missing}不能为空`;
        return;
      }
      document.removeEventListener('keydown', onKey);
      close(values);
    });
    setTimeout(() => form.querySelector('input, textarea, select')?.focus(), 80);
  });
}

async function fanSaveEntity(entity, item) {
  const values = await fanOpenEditor(entity, item);
  if (!values) return;
  try {
    if (item) {
      await fanAdminUpdate(entity, item.id, values);
      fanShowToast(`已保存${fanMeta[entity].singular}修改`, { type: 'success' });
    } else {
      await fanAdminCreate(entity, values);
      fanState.entities[entity].page = 1;
      fanShowToast(`已新增${fanMeta[entity].singular}`, { type: 'success' });
    }
    await fanLoadEntity(entity);
  } catch (err) {
    if (fanHandleAuthError(err)) return;
    fanShowToast(err.message || '保存失败', { type: 'error' });
  }
}

async function fanDeleteEntity(entity, item) {
  const ok = await fanShowModal({
    title: `删除${fanMeta[entity].singular}`,
    content: `<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">确定删除「<b>${fanEscapeHtml(item.title || item.name || item.id)}</b>」吗？此操作不可恢复。</p>`,
    confirmText: '删除',
    cancelText: '取消',
    danger: true,
  });
  if (!ok) return;
  try {
    await fanAdminDelete(entity, item.id);
    const es = fanState.entities[entity];
    if (es.result && es.result.list.length === 1 && es.page > 1) es.page -= 1;
    fanShowToast(`已删除${fanMeta[entity].singular}`, { type: 'success' });
    await fanLoadEntity(entity);
  } catch (err) {
    if (fanHandleAuthError(err)) return;
    fanShowToast(err.message || '删除失败', { type: 'error' });
  }
}

/* ============================================================
   五、事件绑定（统一委托到后台外壳）
   ============================================================ */
function fanHandleAuthError(err) {
  if (err && (err.code === 401 || err.code === '401')) {
    fanShowGate('登录已过期，请重新登录');
    return true;
  }
  return false;
}

shell.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-admin-tab]');
  if (tab) {
    fanSwitchTab(tab.dataset.adminTab);
    return;
  }
  if (e.target.closest('[data-act="logout"]')) {
    fanAdminLogout();
    fanSession = null;
    fanShowGate();
    fanShowToast('已退出后台', { type: 'info' });
    return;
  }
  if (e.target.closest('[data-act="refresh"]')) {
    if (fanState.tab === 'dashboard') fanLoadStats();
    else fanLoadEntity(fanState.tab);
    fanShowToast('正在刷新数据', { type: 'info' });
    return;
  }
  const add = e.target.closest('[data-act="admin-add"]');
  if (add) {
    fanSaveEntity(add.dataset.entity, null);
    return;
  }
  const edit = e.target.closest('[data-act="admin-edit"]');
  if (edit) {
    const entity = edit.dataset.entity;
    const item = fanState.entities[entity].result?.list.find((x) => x.id === edit.dataset.id);
    if (item) fanSaveEntity(entity, item);
    return;
  }
  const del = e.target.closest('[data-act="admin-delete"]');
  if (del) {
    const entity = del.dataset.entity;
    const item = fanState.entities[entity].result?.list.find((x) => x.id === del.dataset.id);
    if (item) fanDeleteEntity(entity, item);
    return;
  }
  const page = e.target.closest('[data-act="admin-page"]');
  if (page) {
    const entity = page.dataset.entity;
    fanState.entities[entity].page = Number(page.dataset.page) || 1;
    fanLoadEntity(entity);
  }
});

shell.addEventListener('input', (e) => {
  const input = e.target.closest('[data-admin-search]');
  if (!input) return;
  const entity = input.dataset.entity;
  clearTimeout(fanSearchTimer);
  fanSearchTimer = setTimeout(() => {
    if (fanState.tab !== entity) return;
    fanState.entities[entity].keyword = input.value.trim();
    fanState.entities[entity].page = 1;
    fanLoadEntity(entity);
  }, 250);
});

window.addEventListener('resize', () => {
  if (fanState.tab === 'dashboard' && fanState.stats) fanDrawChart(fanState.stats.trend, false);
});

/* ============================================================
   六、启动
   ============================================================ */
if (fanGetAdminSession()) fanRenderAdmin();
else fanShowGate();
