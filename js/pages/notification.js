/* ============================================================
   彧（yù）· 消息通知页
   类型筛选 Tabs / 未读高亮与红点 / 点击已读
   全部已读 / 底部导航角标联动 / 系统公告弹层
   ============================================================ */

import { fetchNotifications } from '../api.js';
import {
  initPage,
  svgOf,
  fanAvatar,
  updateNavBadge,
  showModal,
  showToast,
  renderEmpty,
  renderError,
} from '../components.js';
import { storage, formatTime, escapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main } = initPage({ back: true, navActive: 'notification', title: '消息通知' });

const TABS = [
  { key: 'all', label: '全部' },
  { key: 'like', label: '赞' },
  { key: 'comment', label: '评论' },
  { key: 'follow', label: '关注' },
  { key: 'system', label: '系统' },
];

const TYPE_META = {
  like: { label: '赞', icon: 'heartFill', cls: 'like' },
  comment: { label: '评论', icon: 'comment', cls: 'comment' },
  follow: { label: '关注', icon: 'user', cls: 'follow' },
  system: { label: '系统', icon: 'bell', cls: 'system' },
};

let notices = [];
let currentTab = 'all';
let unreadCount = 0;

main.innerHTML = `
  <div class="fan-notice-tool">
    <button type="button" class="fan-notice-tool__btn" data-act="read-all">${svgOf('check')}全部已读</button>
  </div>
  <div class="fan-tabs fan-notice-tabs" id="noticeTabs" role="tablist" aria-label="消息类型">
    ${TABS.map((t, i) => `
      <button type="button" class="fan-tabs__item${i === 0 ? ' is-active' : ''}" role="tab"
        data-tab="${t.key}" aria-selected="${i === 0}">${t.label}</button>`).join('')}
    <span class="fan-tabs__indicator" style="--tab-count:${TABS.length};--tab-index:0" aria-hidden="true"></span>
  </div>
  <div class="fan-notice-list" id="noticeList" aria-live="polite"></div>`;

/* ---------- 数据加载 ---------- */
async function loadNotices() {
  const listEl = document.getElementById('noticeList');
  listEl.innerHTML = `
    <article class="fan-card fan-notice" aria-hidden="true">
      <div class="fan-skeleton fan-skeleton--circle" style="width:42px;height:42px"></div>
      <div style="flex:1">
        <div class="fan-skeleton" style="width:92%;height:13px"></div>
        <div class="fan-skeleton" style="width:60%;height:13px;margin-top:8px"></div>
        <div class="fan-skeleton" style="width:120px;height:11px;margin-top:8px"></div>
      </div>
    </article>`.repeat(5);
  try {
    const data = await fetchNotifications();
    notices = data.list || [];
    unreadCount = notices.filter((n) => n.unread).length;
    storage.set('fan_unread', unreadCount);
    updateNavBadge(unreadCount);
    renderList();
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(renderError(err.message, loadNotices));
  }
}

/* ---------- 类型筛选 ---------- */
document.getElementById('noticeTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]');
  if (!btn || btn.dataset.tab === currentTab) return;
  currentTab = btn.dataset.tab;
  const idx = TABS.findIndex((t) => t.key === currentTab);
  document.querySelector('.fan-notice-tabs .fan-tabs__indicator')
    .style.setProperty('--tab-index', idx);
  document.querySelectorAll('.fan-notice-tabs [data-tab]').forEach((b) => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  renderList();
});

/* ---------- 列表渲染 ---------- */
function renderList() {
  const listEl = document.getElementById('noticeList');
  const items = currentTab === 'all' ? notices : notices.filter((n) => n.type === currentTab);
  if (!items.length) {
    listEl.innerHTML = '';
    listEl.appendChild(renderEmpty({
      title: '暂无该类型的消息',
      desc: '多去发现页逛逛，很快就会有新消息啦',
    }));
    return;
  }
  listEl.innerHTML = items.map(noticeHTML).join('');
}

function noticeHTML(n) {
  const meta = TYPE_META[n.type] || TYPE_META.system;
  return `
  <article class="fan-card fan-notice${n.unread ? ' is-unread' : ''}" data-id="${n.id}" role="link" tabindex="0">
    ${fanAvatar(n.actor.name, n.actor.seed, 42, 'fan-notice__avatar')}
    <div class="fan-notice__body">
      <p class="fan-notice__text">
        <b>${escapeHtml(n.actor.name)}</b> ${escapeHtml(n.action)}
        <span class="fan-notice__target">${escapeHtml(n.target)}</span>
      </p>
      <p class="fan-notice__meta">
        <span class="fan-notice__type fan-notice__type--${meta.cls}">${svgOf(meta.icon)}${meta.label}</span>
        <span>${formatTime(n.time)}</span>
      </p>
    </div>
    ${n.unread ? '<span class="fan-notice__dot" aria-label="未读"></span>' : ''}
  </article>`;
}

/* ---------- 点击已读 + 跳转 ---------- */
function markRead(id) {
  const n = notices.find((x) => x.id === id);
  if (n && n.unread) {
    n.unread = false;
    unreadCount = Math.max(0, unreadCount - 1);
    storage.set('fan_unread', unreadCount);
    updateNavBadge(unreadCount);
  }
}

main.addEventListener('click', async (e) => {
  /* 全部已读 */
  if (e.target.closest('[data-act="read-all"]')) {
    if (!unreadCount) {
      showToast('没有未读消息', { type: 'info' });
      return;
    }
    notices.forEach((n) => { n.unread = false; });
    unreadCount = 0;
    storage.set('fan_unread', 0);
    updateNavBadge(0);
    renderList();
    showToast('已全部标记为已读', { type: 'success' });
    return;
  }
  /* 通知卡片 */
  const card = e.target.closest('.fan-notice');
  if (!card) return;
  const notice = notices.find((n) => n.id === card.dataset.id);
  if (!notice) return;
  markRead(notice.id);
  card.classList.remove('is-unread');
  card.querySelector('.fan-notice__dot')?.remove();
  if (notice.type === 'system') {
    await showModal({
      title: '系统公告',
      content: `<p style="font-size:13.5px;line-height:1.8;color:var(--fan-text-2)">${escapeHtml(notice.target)}</p>`,
      showCancel: false,
      confirmText: '知道了',
    });
    return;
  }
  if (notice.type === 'follow') {
    window.location.href = 'user.html';
    return;
  }
  window.location.href = notice.targetType === '回答' ? 'answer.html' : 'question.html';
});

/* ---------- 启动 ---------- */
loadNotices();
