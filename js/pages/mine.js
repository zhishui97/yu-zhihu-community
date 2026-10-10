/* ============================================================
   彧（yù）· 个人中心页
   用户资料卡（渐变封面 / 悬浮头像 / 数据统计 / 未登录引导）
   内容 Tabs：提问 / 回答 / 收藏
   功能菜单：设置 / 后台管理 / 关于 / 退出登录（二次确认）
   ============================================================ */

import { fetchUser } from '../api.js';
import {
  initPage,
  svgOf,
  fanAvatar,
  showModal,
  showToast,
  renderError,
} from '../components.js';
import { storage, formatNumber, formatTime, escapeHtml } from '../utils.js';

/* ---------- 页面骨架：品牌头部 + 设置入口 ---------- */
const { main } = initPage({
  navActive: 'mine',
  headerCustom: `
    <div class="fan-header__inner">
      <a class="fan-brand" href="index.html" aria-label="彧 首页">
        <img class="fan-brand__logo" src="images/icons/logo.svg" alt="" width="30" height="30">
        <span class="fan-brand__name">彧</span>
      </a>
      <span class="fan-header__title">我的</span>
      <button type="button" class="fan-icon-btn" data-goto="settings.html" aria-label="前往设置">${svgOf('settings')}</button>
    </div>`,
});

const loggedIn = !!storage.get('fan_user', null);
let meData = null;

/* ---------- 骨架屏 ---------- */
main.innerHTML = `
  <section id="profileWrap" aria-label="用户资料"></section>
  <div id="meTabsWrap" aria-label="我的内容"></div>
  <section id="meMenu" aria-label="功能菜单"></section>`;

/* ---------- 数据加载 ---------- */
async function loadMine() {
  const profileEl = document.getElementById('profileWrap');
  profileEl.innerHTML = `
    <article class="fan-card fan-profile" aria-hidden="true">
      <div class="fan-skeleton fan-profile__cover" style="height:86px;border-radius:0"></div>
      <div class="fan-profile__main" style="margin-top:12px">
        <div class="fan-skeleton fan-skeleton--circle" style="width:66px;height:66px"></div>
        <div style="flex:1">
          <div class="fan-skeleton" style="width:110px;height:16px"></div>
          <div class="fan-skeleton" style="width:80%;height:12px;margin-top:8px"></div>
        </div>
      </div>
    </article>`;
  try {
    const data = await fetchUser();
    meData = data.me;
    renderProfile();
    renderTabs();
    renderMenu();
  } catch (err) {
    document.getElementById('profileWrap').innerHTML = '';
    document.getElementById('profileWrap').appendChild(renderError(err.message, loadMine));
  }
}

/* ---------- 用户资料卡 ---------- */
function renderProfile() {
  const profileEl = document.getElementById('profileWrap');
  if (!loggedIn) {
    profileEl.innerHTML = `
      <article class="fan-card fan-profile fan-profile--guest">
        <div class="fan-profile__cover"></div>
        <div class="fan-profile__main">
          <div class="fan-profile__avatar">${fanAvatar('彧', 0, 66)}</div>
          <div class="fan-profile__who">
            <h2 class="fan-profile__name">游客模式</h2>
            <p class="fan-profile__bio">登录后同步你的提问、回答与收藏</p>
          </div>
          <button type="button" class="fan-btn fan-btn--sm fan-profile__edit" data-goto="login.html">登录 / 注册</button>
        </div>
        <div class="fan-profile__stats">
          <div class="fan-profile__stat"><b>0</b><span>关注</span></div>
          <div class="fan-profile__stat"><b>0</b><span>粉丝</span></div>
          <div class="fan-profile__stat"><b>0</b><span>获赞</span></div>
          <div class="fan-profile__stat"><b>0</b><span>收藏</span></div>
        </div>
      </article>`;
    return;
  }
  /* 合并设置页保存的资料（fan_profile）与 Mock 数据 */
  const me = { ...meData, ...storage.get('fan_profile', {}) };
  const isAdmin = me.role === 'admin';
  profileEl.innerHTML = `
    <article class="fan-card fan-profile">
      <div class="fan-profile__cover"></div>
      <div class="fan-profile__main">
        <div class="fan-profile__avatar">${fanAvatar(me.name, me.avatarSeed, 66)}</div>
        <div class="fan-profile__who">
          <h2 class="fan-profile__name">${escapeHtml(me.name)}
            ${isAdmin ? `<span class="fan-profile__badge">${svgOf('shield')}管理员</span>` : ''}
          </h2>
          <p class="fan-profile__bio">${escapeHtml(me.bio || '')}</p>
        </div>
        <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost fan-profile__edit" data-goto="settings.html">编辑资料</button>
      </div>
      <div class="fan-profile__stats">
        <div class="fan-profile__stat"><b>${formatNumber(me.following)}</b><span>关注</span></div>
        <div class="fan-profile__stat"><b>${formatNumber(me.followers)}</b><span>粉丝</span></div>
        <div class="fan-profile__stat"><b>${formatNumber(me.likes)}</b><span>获赞</span></div>
        <div class="fan-profile__stat"><b>${formatNumber(me.collects)}</b><span>收藏</span></div>
      </div>
    </article>`;
}

/* ---------- 内容 Tabs ---------- */
const ME_TABS = [
  { key: 'questions', label: '提问' },
  { key: 'answers', label: '回答' },
  { key: 'favorites', label: '收藏' },
];

function renderTabs() {
  const wrap = document.getElementById('meTabsWrap');
  wrap.innerHTML = `
    <div class="fan-tabs fan-me-tabs" id="meTabs" role="tablist" aria-label="我的内容">
      ${ME_TABS.map((t, i) => `
        <button type="button" class="fan-tabs__item${i === 0 ? ' is-active' : ''}" role="tab"
          data-tab="${t.key}" aria-selected="${i === 0}">${t.label}</button>`).join('')}
      <span class="fan-tabs__indicator" style="--tab-count:${ME_TABS.length};--tab-index:0" aria-hidden="true"></span>
    </div>
    <div class="fan-me-list" id="meList" aria-live="polite"></div>`;
  renderMeList('questions');

  document.getElementById('meTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    const idx = ME_TABS.findIndex((t) => t.key === btn.dataset.tab);
    document.getElementById('meTabs').querySelector('.fan-tabs__indicator')
      .style.setProperty('--tab-index', idx);
    wrap.querySelectorAll('[data-tab]').forEach((b) => {
      const active = b.dataset.tab === btn.dataset.tab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderMeList(btn.dataset.tab);
  });
}

function renderMeList(key) {
  const listEl = document.getElementById('meList');
  const items = meData[{
    questions: 'myQuestions',
    answers: 'myAnswers',
    favorites: 'myFavorites',
  }[key]] || [];
  listEl.innerHTML = items.map((item, i) => meItemHTML(key, item, i)).join('');
}

function meItemHTML(key, item, i) {
  const delay = i * 50;
  if (key === 'questions') {
    return `
    <article class="fan-card fan-card--hover fan-me-item" style="animation-delay:${delay}ms" data-goto="question.html?id=${item.id}" role="link" tabindex="0">
      <h3 class="fan-me-item__title">${escapeHtml(item.title)}</h3>
      <p class="fan-me-item__meta" style="margin-top:8px">
        <span>${svgOf('comment')}${formatNumber(item.answers)} 个回答</span>
        <span>${svgOf('clock')}${formatTime(item.time)}</span>
      </p>
    </article>`;
  }
  if (key === 'answers') {
    return `
    <article class="fan-card fan-card--hover fan-me-item" style="animation-delay:${delay}ms" data-goto="answer.html" role="link" tabindex="0">
      <p class="fan-me-item__qtitle">来自问题 · ${escapeHtml(item.questionTitle)}</p>
      <p class="fan-me-item__excerpt">${escapeHtml(item.excerpt)}</p>
      <p class="fan-me-item__meta">
        <span>${svgOf('clock')}${formatTime(item.time)}</span>
        <span class="fan-me-item__likes">${svgOf('heart')}${formatNumber(item.likes)} 赞同</span>
      </p>
    </article>`;
  }
  return `
    <article class="fan-card fan-card--hover fan-me-item" style="animation-delay:${delay}ms" data-goto="question.html?id=${item.id}" role="link" tabindex="0">
      <h3 class="fan-me-item__title">${escapeHtml(item.title)}</h3>
      <p class="fan-me-item__meta" style="margin-top:8px">
        <span>${svgOf('user')}${escapeHtml(item.author)}</span>
        <span>${svgOf('clock')}${formatTime(item.time)}</span>
      </p>
    </article>`;
}

/* ---------- 功能菜单 ---------- */
function renderMenu() {
  const menuEl = document.getElementById('meMenu');
  const items = [];
  if (loggedIn) {
    items.push(menuItemHTML('settings', '设置与主题', '#5b7cfa → #8a5cf6', 'settings.html'));
    if (meData?.role === 'admin') {
      items.push(menuItemHTML('shield', '后台管理', '#3ec9a7 → #2ea6f2', 'admin.html'));
    }
    items.push(menuItemHTML('info', '关于彧', '#f6b94b → #f57b4a', null, 'about'));
  }
  menuEl.innerHTML = items.length
    ? `<div class="fan-card fan-menu">${items.join('')}</div>${logoutHTML()}`
    : '';
}

function menuItemHTML(icon, text, gradient, goto, act) {
  const [c1, c2] = gradient.split(' → ');
  return `
  <button type="button" class="fan-list-item" ${goto ? `data-goto="${goto}"` : `data-act="${act}"`}>
    <span class="fan-list-item__icon" style="background:linear-gradient(135deg,${c1},${c2})">${svgOf(icon)}</span>
    <span class="fan-list-item__text">${text}</span>
    ${svgOf('chevronRight', 'fan-list-item__arrow')}
  </button>`;
}

function logoutHTML() {
  return `
  <button type="button" class="fan-btn fan-logout" data-act="logout">退出登录</button>`;
}

/* ---------- 菜单交互 ---------- */
main.addEventListener('click', async (e) => {
  const aboutBtn = e.target.closest('[data-act="about"]');
  if (aboutBtn) {
    await showModal({
      title: '关于彧',
      content: `
        <div style="font-size:13.5px;line-height:2;color:var(--fan-text-2)">
          <p>彧（yù）— 移动端知识问答社区</p>
          <p>《高级网页设计 I》课程项目 · 原生 HTML5 / CSS3 / JavaScript 实现</p>
          <p>开发者：<b>24002120314 樊博</b></p>
          <p>版本 v1.0.0 · 2026-10</p>
        </div>`,
      showCancel: false,
      confirmText: '知道了',
    });
    return;
  }
  const logoutBtn = e.target.closest('[data-act="logout"]');
  if (logoutBtn) {
    const ok = await showModal({
      title: '退出登录',
      content: '<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">确定要退出当前账号吗？本地收藏与发布内容不会丢失。</p>',
      confirmText: '退出',
      cancelText: '再想想',
      danger: true,
    });
    if (ok) {
      storage.remove('fan_user');
      showToast('已退出登录', { type: 'success' });
      window.setTimeout(() => { window.location.href = 'login.html'; }, 600);
    }
  }
});

/* ---------- 启动 ---------- */
loadMine();
