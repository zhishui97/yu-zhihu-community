/* ============================================================
   彧（yù）· 后台管理页
   管理员权限门 / 数据统计卡 / 内容审核（通过·驳回）
   用户管理（封禁·解封二次确认）/ 全部卡片布局无表格
   ============================================================ */

import { fetchAdmin } from '../api.js';
import {
  initPage,
  svgOf,
  fanAvatar,
  showModal,
  showToast,
  renderError,
} from '../components.js';
import { storage, formatTime, escapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main } = initPage({ back: true, nav: false, title: '后台管理' });

let adminData = null;
let pendingCount = 0;

/* ---------- 权限门 ---------- */
const isLoggedIn = !!storage.get('fan_user', null);

function renderGate() {
  main.innerHTML = `
    <article class="fan-card fan-admin-gate">
      <div class="fan-admin-gate__icon">${svgOf('shield')}</div>
      <h2 class="fan-admin-gate__title">需要管理员权限</h2>
      <p class="fan-admin-gate__desc">登录后即可进入后台管理体验<br>演示账号无需密码，点击下方按钮直接进入</p>
      <button type="button" class="fan-btn fan-btn--primary" data-act="admin-enter">以管理员身份体验</button>
      <button type="button" class="fan-btn fan-btn--ghost" data-goto="login.html" style="margin-top:10px">去登录</button>
    </article>`;
}

main.addEventListener('click', (e) => {
  const enter = e.target.closest('[data-act="admin-enter"]');
  if (enter) {
    storage.set('fan_user', { name: '樊博', role: 'admin', loginTime: new Date().toISOString() });
    showToast('已进入管理员模式', { type: 'success' });
    loadAdmin();
  }
});

/* ---------- 骨架屏 ---------- */
const SKELETON = `
  <div class="fan-admin-stats">
    ${'<article class="fan-card fan-admin-stat"><div class="fan-skeleton" style="width:60%;height:12px"></div><div class="fan-skeleton" style="width:40%;height:20px;margin-top:10px"></div></article>'.repeat(4)}
  </div>
  <article class="fan-card" style="padding:16px">
    <div class="fan-skeleton" style="width:100%;height:14px"></div>
    <div class="fan-skeleton" style="width:88%;height:14px;margin-top:14px"></div>
    <div class="fan-skeleton" style="width:92%;height:14px;margin-top:14px"></div>
  </article>`;

/* ---------- 数据加载 ---------- */
async function loadAdmin() {
  main.innerHTML = SKELETON;
  try {
    adminData = await fetchAdmin();
    pendingCount = adminData.reviews.filter((r) => r.status === 'pending').length;
    renderDashboard();
  } catch (err) {
    main.innerHTML = '';
    main.appendChild(renderError(err.message, loadAdmin));
  }
}

function renderDashboard() {
  main.innerHTML = `
    <div class="fan-admin-stats" id="adminStats">
      ${adminData.stats.map((s, i) => `
        <article class="fan-card fan-admin-stat" style="animation-delay:${i * 50}ms">
          <p class="fan-admin-stat__label">${escapeHtml(s.label)}</p>
          <p class="fan-admin-stat__value" data-stat-key="${s.key}">${s.key === 'pending' ? pendingCount : escapeHtml(String(s.value))}</p>
          <span class="fan-admin-stat__delta ${s.up ? 'is-up' : 'is-down'}">
            ${svgOf(s.up ? 'trendingUp' : 'trendingDown')}${escapeHtml(s.delta)} 较昨日
          </span>
        </article>`).join('')}
    </div>
    <div class="fan-tabs fan-admin-tabs" id="adminTabs" role="tablist" aria-label="后台管理栏目">
      <button type="button" class="fan-tabs__item is-active" role="tab" data-tab="review" aria-selected="true">内容审核</button>
      <button type="button" class="fan-tabs__item" role="tab" data-tab="user" aria-selected="false">用户管理</button>
      <span class="fan-tabs__indicator" style="--tab-count:2;--tab-index:0" aria-hidden="true"></span>
    </div>
    <div class="fan-admin-list" id="adminList" aria-live="polite"></div>`;

  document.getElementById('adminTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    const idx = btn.dataset.tab === 'review' ? 0 : 1;
    document.getElementById('adminTabs').querySelector('.fan-tabs__indicator')
      .style.setProperty('--tab-index', idx);
    document.querySelectorAll('#adminTabs [data-tab]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderList(btn.dataset.tab);
  });

  renderList('review');
}

/* ---------- 列表渲染 ---------- */
function renderList(tab) {
  const listEl = document.getElementById('adminList');
  if (tab === 'review') {
    const items = adminData.reviews.filter((r) => r.status === 'pending');
    if (!items.length) {
      listEl.innerHTML = `
        <div class="fan-card" style="padding:32px 16px;text-align:center">
          <p style="font-size:13.5px;color:var(--fan-text-3)">太棒了，暂无待审核内容 🎉</p>
        </div>`;
      return;
    }
    listEl.innerHTML = items.map(reviewHTML).join('');
    return;
  }
  listEl.innerHTML = adminData.users.map(userHTML).join('');
}

function reviewHTML(r) {
  return `
  <article class="fan-card fan-admin-review" data-id="${r.id}">
    <div class="fan-admin-review__head">
      <span class="fan-admin-review__type">${escapeHtml(r.type)}</span>
      <h3 class="fan-admin-review__title">${escapeHtml(r.title)}</h3>
    </div>
    <div class="fan-admin-review__meta">
      <span>${escapeHtml(r.author)} · ${formatTime(r.time)}</span>
      <div class="fan-admin-review__actions">
        <button type="button" class="fan-btn fan-btn--sm" data-act="approve" data-id="${r.id}">通过</button>
        <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="reject" data-id="${r.id}">驳回</button>
      </div>
    </div>
  </article>`;
}

function userHTML(u) {
  const banned = u.status === 'banned';
  return `
  <article class="fan-card fan-admin-user" data-id="${u.id}">
    ${fanAvatar(u.name, u.seed, 40)}
    <div class="fan-admin-user__who">
      <p class="fan-admin-user__name">${escapeHtml(u.name)}</p>
      <p class="fan-admin-user__meta">${escapeHtml(u.regTime)} 注册 · ${u.posts} 条内容 · ${u.id}</p>
    </div>
    <span class="fan-chip ${banned ? 'fan-chip--bad' : 'fan-chip--ok'}" data-status="${u.id}">${banned ? '已封禁' : '正常'}</span>
    <button type="button" class="fan-btn fan-btn--sm ${banned ? 'fan-btn--soft' : 'fan-btn--danger'}" data-act="${banned ? 'unban' : 'ban'}" data-id="${u.id}">
      ${banned ? '解封' : '封禁'}
    </button>
  </article>`;
}

/* ---------- 审核操作 ---------- */
async function handleReview(id, pass) {
  const review = adminData.reviews.find((r) => r.id === id);
  const card = main.querySelector(`.fan-admin-review[data-id="${id}"]`);
  if (!review || !card) return;
  review.status = pass ? 'ok' : 'bad';
  pendingCount = adminData.reviews.filter((r) => r.status === 'pending').length;
  const statEl = main.querySelector('[data-stat-key="pending"]');
  if (statEl) statEl.textContent = pendingCount;
  card.classList.add('is-leaving');
  showToast(pass ? `已通过「${review.title.slice(0, 10)}…」` : `已驳回「${review.title.slice(0, 10)}…」`, {
    type: pass ? 'success' : 'info',
  });
  window.setTimeout(() => renderList('review'), 320);
}

/* ---------- 用户封禁 / 解封 ---------- */
async function handleUser(id, ban) {
  const user = adminData.users.find((u) => u.id === id);
  if (!user) return;
  const ok = await showModal({
    title: ban ? '封禁用户' : '解封用户',
    content: `<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">确定要${ban ? '封禁' : '解封'}用户 <b>${escapeHtml(user.name)}</b> 吗？</p>`,
    confirmText: ban ? '封禁' : '解封',
    danger: ban,
  });
  if (!ok) return;
  user.status = ban ? 'banned' : 'normal';
  const row = main.querySelector(`.fan-admin-user[data-id="${id}"]`);
  if (row) {
    row.querySelector('.fan-chip').className = `fan-chip ${ban ? 'fan-chip--bad' : 'fan-chip--ok'}`;
    row.querySelector('.fan-chip').textContent = ban ? '已封禁' : '正常';
    const btn = row.querySelector('button');
    btn.dataset.act = ban ? 'unban' : 'ban';
    btn.textContent = ban ? '解封' : '封禁';
    btn.className = `fan-btn fan-btn--sm ${ban ? 'fan-btn--soft' : 'fan-btn--danger'}`;
  }
  showToast(`${ban ? '已封禁' : '已解封'}用户 ${user.name}`, { type: 'success' });
}

/* ---------- 交互委托 ---------- */
main.addEventListener('click', (e) => {
  const approve = e.target.closest('[data-act="approve"]');
  if (approve) { handleReview(approve.dataset.id, true); return; }
  const reject = e.target.closest('[data-act="reject"]');
  if (reject) { handleReview(reject.dataset.id, false); return; }
  const banBtn = e.target.closest('[data-act="ban"]');
  if (banBtn) { handleUser(banBtn.dataset.id, true); return; }
  const unbanBtn = e.target.closest('[data-act="unban"]');
  if (unbanBtn) { handleUser(unbanBtn.dataset.id, false); }
});

/* ---------- 启动 ---------- */
if (isLoggedIn) loadAdmin();
else renderGate();
