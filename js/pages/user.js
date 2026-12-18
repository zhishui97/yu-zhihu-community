/* 24002120314 樊博 · 2026-12-04 */
/* ============================================================
   彧（yù）· 用户主页（他人主页）
   认证资料卡（关注切换 + 本地持久化）/ 数据统计
   动态 / 回答 / 提问 Tabs
   ============================================================ */

import { fanFetchUser } from '../api.js';
import { fanInitPage, fanSvgOf, fanAvatar, fanShowToast, fanRenderError } from '../components.js';
import { fanStorage, fanFormatNumber, fanFormatTime, fanEscapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main } = fanInitPage({ back: true, nav: false, title: '用户主页' });

main.innerHTML = `
  <section id="fanUserProfile" aria-label="用户资料"></section>
  <div id="fanUserTabsWrap" aria-label="用户内容"></div>`;

let fanOther = null;

/* ---------- 数据加载 ---------- */
async function fanLoadUser() {
  const profileEl = document.getElementById('fanUserProfile');
  profileEl.innerHTML = `
    <article class="fan-card fan-u-profile" aria-hidden="true">
      <div class="fan-skeleton fan-u-profile__cover" style="height:92px;border-radius:0"></div>
      <div class="fan-u-profile__main" style="margin-top:12px">
        <div class="fan-skeleton fan-skeleton--circle" style="width:66px;height:66px"></div>
        <div style="flex:1">
          <div class="fan-skeleton" style="width:110px;height:16px"></div>
          <div class="fan-skeleton" style="width:80%;height:12px;margin-top:8px"></div>
        </div>
      </div>
    </article>`;
  try {
    const data = await fanFetchUser();
    fanOther = data.other;
    fanRenderProfile();
    fanRenderTabs();
  } catch (err) {
    profileEl.innerHTML = '';
    profileEl.appendChild(fanRenderError(err.message, fanLoadUser));
  }
}

/* ---------- 资料卡 ---------- */
function fanRenderProfile() {
  const p = fanOther.profile;
  const followed = fanStorage.get('fan_followed_users', []).includes(p.name);
  document.getElementById('fanUserProfile').innerHTML = `
    <article class="fan-card fan-u-profile">
      <div class="fan-u-profile__cover"></div>
      <div class="fan-u-profile__main">
        <div class="fan-u-profile__avatar">${fanAvatar(p.name, p.avatarSeed, 66)}</div>
        <div class="fan-u-profile__who">
          <h1 class="fan-u-profile__name">${fanEscapeHtml(p.name)}
            ${p.verified ? `<span class="fan-u-profile__badge">${fanSvgOf('check', 'fan-icon')}已认证</span>` : ''}
          </h1>
          <p class="fan-u-profile__bio">${fanEscapeHtml(p.bio || '')}</p>
        </div>
        <button type="button" class="fan-btn fan-btn--sm ${followed ? 'fan-btn--ghost' : 'fan-btn--primary'} fan-u-profile__follow" data-act="follow" data-followed="${followed ? 1 : 0}" aria-pressed="${followed}">
          ${followed ? '已关注' : '+ 关注'}
        </button>
      </div>
      <div class="fan-u-profile__stats">
        <div class="fan-u-profile__stat"><b>${fanFormatNumber(p.following)}</b><span>关注</span></div>
        <div class="fan-u-profile__stat"><b>${fanFormatNumber(p.followers)}</b><span>粉丝</span></div>
        <div class="fan-u-profile__stat"><b>${fanFormatNumber(p.likes)}</b><span>获赞</span></div>
      </div>
    </article>`;
}

/* ---------- 内容 Tabs ---------- */
const fanUTabs = [
  { key: 'activities', label: '动态' },
  { key: 'answers', label: '回答' },
  { key: 'questions', label: '提问' },
];

const fanActIcon = { answer: 'comment', follow: 'user', like: 'heartFill' };

function fanRenderTabs() {
  const wrap = document.getElementById('fanUserTabsWrap');
  wrap.innerHTML = `
    <div class="fan-tabs fan-u-tabs" id="fanUserTabs" role="tablist" aria-label="用户内容">
      ${fanUTabs.map((t, i) => `
        <button type="button" class="fan-tabs__item${i === 0 ? ' is-active' : ''}" role="tab"
          data-tab="${t.key}" aria-selected="${i === 0}">${t.label}</button>`).join('')}
      <span class="fan-tabs__indicator" style="--tab-count:${fanUTabs.length};--tab-index:0" aria-hidden="true"></span>
    </div>
    <div class="fan-u-list" id="fanUserList" aria-live="polite"></div>`;
  fanRenderUList('activities');

  document.getElementById('fanUserTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    const idx = fanUTabs.findIndex((t) => t.key === btn.dataset.tab);
    document.getElementById('fanUserTabs').querySelector('.fan-tabs__indicator')
      .style.setProperty('--tab-index', idx);
    wrap.querySelectorAll('[data-tab]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    fanRenderUList(btn.dataset.tab);
  });
}

function fanRenderUList(key) {
  const listEl = document.getElementById('fanUserList');
  if (key === 'activities') {
    listEl.innerHTML = fanOther.activities.map(fanActivityHTML).join('');
    return;
  }
  const items = fanOther[key] || [];
  listEl.innerHTML = items.map((item, i) => fanUItemHTML(key, item, i)).join('');
}

function fanActivityHTML(a, i) {
  return `
  <article class="fan-card fan-u-activity" style="animation-delay:${i * 45}ms">
    <span class="fan-u-activity__icon fan-u-activity__icon--${a.type}">${fanSvgOf(fanActIcon[a.type] || 'comment', 'fan-icon')}</span>
    <div class="fan-u-activity__text">
      ${fanEscapeHtml(a.text)}
      <span class="fan-u-activity__time">${fanFormatTime(a.time)}</span>
    </div>
  </article>`;
}

function fanUItemHTML(key, item, i) {
  const delay = i * 45;
  if (key === 'answers') {
    return `
    <article class="fan-card fan-card--hover fan-u-item" style="animation-delay:${delay}ms" data-goto="answer.html" role="link" tabindex="0">
      <p class="fan-u-item__qtitle">来自问题 · ${fanEscapeHtml(item.questionTitle)}</p>
      <p class="fan-u-item__excerpt">${fanEscapeHtml(item.excerpt)}</p>
      <p class="fan-u-item__meta">
        <span>${fanSvgOf('clock')}${fanFormatTime(item.time)}</span>
        <span class="fan-u-item__likes">${fanSvgOf('heart')}${fanFormatNumber(item.likes)} 赞同</span>
      </p>
    </article>`;
  }
  return `
    <article class="fan-card fan-card--hover fan-u-item" style="animation-delay:${delay}ms" data-goto="question.html?id=${item.id}" role="link" tabindex="0">
      <h3 class="fan-u-item__title">${fanEscapeHtml(item.title)}</h3>
      <p class="fan-u-item__meta" style="margin-top:8px">
        <span>${fanSvgOf('comment')}${fanFormatNumber(item.answers)} 个回答</span>
        <span>${fanSvgOf('clock')}${fanFormatTime(item.time)}</span>
      </p>
    </article>`;
}

/* ---------- 关注切换 ---------- */
main.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act="follow"]');
  if (!btn) return;
  const name = fanOther.profile.name;
  const wasFollowed = btn.dataset.followed === '1';
  const nowFollowed = !wasFollowed;
  btn.dataset.followed = nowFollowed ? '1' : '0';
  btn.classList.toggle('fan-btn--ghost', nowFollowed);
  btn.classList.toggle('fan-btn--primary', !nowFollowed);
  btn.textContent = nowFollowed ? '已关注' : '+ 关注';
  btn.setAttribute('aria-pressed', String(nowFollowed));
  const list = fanStorage.get('fan_followed_users', []);
  fanStorage.set('fan_followed_users', nowFollowed ? [...list, name] : list.filter((x) => x !== name));
  fanShowToast(nowFollowed ? `已关注 ${name}` : `已取消关注 ${name}`, { type: nowFollowed ? 'success' : 'info' });
});

/* ---------- 启动 ---------- */
fanLoadUser();
