/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 消息页（知乎暗色还原）
   四个分类入口 / 富图标消息列表 / 未读红点 / 全部已读 / 角标联动
   ============================================================ */

import { fanFetchNotifications } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanAvatar,
  fanUpdateNavBadge,
  fanShowModal,
  fanShowToast,
  fanRenderEmpty,
  fanRenderError,
} from '../components.js';
import { fanStorage, fanFormatTime, fanEscapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main, header } = fanInitPage({
  navActive: 'notification',
  headerCustom: `
    <div class="fan-zh-bar fan-msg-bar">
      <h1 class="fan-zh-bar__title fan-zh-bar__title--center">消息</h1>
      <div class="fan-zh-bar__actions">
        <button type="button" class="fan-zh-icon-btn" data-act="archive" aria-label="消息归档">
          ${fanSvgOf('archive')}
        </button>
        <button type="button" class="fan-zh-icon-btn" data-act="new-chat" aria-label="发起新消息">
          ${fanSvgOf('smilePlus')}
        </button>
      </div>
    </div>`,
});
main.classList.add('fan-main--flush');

/* ---------- 分类 ---------- */
const fanCats = [
  { key: 'comment', label: '评论转发@', icon: 'comment', types: ['comment', 'invite', 'answer'] },
  { key: 'like', label: '赞同喜欢', icon: 'heart', types: ['like', 'answer'] },
  { key: 'collect', label: '收藏了我', icon: 'star', types: ['collect'] },
  { key: 'follow', label: '关注订阅', icon: 'bell', types: ['follow', 'activity', 'creator', 'official', 'system', 'research'] },
];
let fanCurrentCat = '';

/* ---------- 页面结构 ---------- */
main.innerHTML = `
  <div class="fan-msg-cats" id="fanMsgCats" role="tablist" aria-label="消息分类">
    ${fanCats.map((c) => `
      <button type="button" class="fan-msg-cat" data-cat="${c.key}" role="tab" aria-selected="false">
        <span class="fan-msg-cat__icon">${fanSvgOf(c.icon)}</span>
        <span class="fan-msg-cat__label">${c.label}</span>
      </button>`).join('')}
  </div>
  <div class="fan-msg-list" id="fanMsgList" aria-live="polite"></div>`;

/* ---------- 状态 ---------- */
let fanNotices = [];

/* ---------- 数据加载 ---------- */
async function fanLoadNotices() {
  const listEl = document.getElementById('fanMsgList');
  listEl.innerHTML = `
    <div class="fan-msg-skeleton" aria-hidden="true">
      ${'<div class="fan-msg-skeleton__row"><span class="fan-skeleton fan-skeleton--circle" style="width:48px;height:48px"></span><div><div class="fan-skeleton" style="width:220px;height:18px"></div><div class="fan-skeleton" style="width:280px;height:14px;margin-top:10px"></div></div></div>'.repeat(6)}
    </div>`;
  try {
    const data = await fanFetchNotifications();
    fanNotices = data.list || [];
    const unread = fanNotices.filter((n) => n.unread).length;
    fanStorage.set('fan_unread', unread);
    fanUpdateNavBadge(unread);
    fanRenderList();
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderError(err.message, fanLoadNotices));
  }
}

/* ---------- 分类筛选 ---------- */
document.getElementById('fanMsgCats').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cat]');
  if (!btn) return;
  fanCurrentCat = fanCurrentCat === btn.dataset.cat ? '' : btn.dataset.cat;
  document.querySelectorAll('.fan-msg-cat').forEach((b) => {
    const active = b.dataset.cat === fanCurrentCat;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  fanRenderList();
});

/* ---------- 列表 ---------- */
function fanVisibleNotices() {
  if (!fanCurrentCat) return fanNotices;
  const cat = fanCats.find((c) => c.key === fanCurrentCat);
  return fanNotices.filter((n) => cat.types.includes(n.type));
}

function fanAvatarsHTML(n) {
  if (!n.avatars || !n.avatars.length) return '';
  return `<span class="fan-msg-avatars">${n.avatars
    .map((a) => fanAvatar(a.name, a.seed, 20, 'fan-msg-avatars__item'))
    .join('')}</span>`;
}

function fanNoticeHTML(n) {
  const both = n.date && n.badge;
  return `
  <article class="fan-msg-item${n.unread ? ' is-unread' : ''}" data-id="${n.id}" role="link" tabindex="0">
    <span class="fan-msg-item__icon fan-msg-item__icon--${n.tone}">${fanSvgOf(n.icon)}</span>
    <div class="fan-msg-item__body">
      <div class="fan-msg-item__titleline">
        <h3 class="fan-msg-item__title">${fanEscapeHtml(n.title)}</h3>
        ${n.muted ? `<span class="fan-msg-item__muted" aria-label="已静音">${fanSvgOf('bellOff')}</span>` : ''}
      </div>
      <p class="fan-msg-item__sub">
        ${fanAvatarsHTML(n)}
        <span class="fan-msg-item__text">${fanEscapeHtml(n.text)}</span>
      </p>
    </div>
    <div class="fan-msg-item__meta${both ? ' fan-msg-item__meta--spread' : ''}">
      ${n.date ? `<span class="fan-msg-item__date">${fanEscapeHtml(n.date)}</span>` : ''}
      ${n.badge ? `<span class="fan-msg-item__badge">${fanEscapeHtml(n.badge)}</span>` : ''}
      ${n.dot ? '<span class="fan-msg-item__dot" aria-label="未读"></span>' : ''}
    </div>
  </article>`;
}

function fanRenderList() {
  const listEl = document.getElementById('fanMsgList');
  const items = fanVisibleNotices();
  if (!items.length) {
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderEmpty({
      title: '暂无该类型的消息',
      desc: '去首页逛逛，很快就会有新消息啦',
    }));
    return;
  }
  listEl.innerHTML = `<div class="fan-msg-gap"></div>${items.map((n, i) => (
    fanNoticeHTML(n) + (i === 1 && !fanCurrentCat ? '<div class="fan-msg-gap fan-msg-gap--thin"></div>' : '')
  )).join('')}`;
}

/* ---------- 点击消息 ---------- */
function fanClearBadge(item) {
  item.classList.remove('is-unread');
  item.querySelector('.fan-msg-item__badge')?.remove();
  item.querySelector('.fan-msg-item__dot')?.remove();
}

main.addEventListener('click', async (e) => {
  const item = e.target.closest('.fan-msg-item');
  if (!item) return;
  const n = fanNotices.find((x) => x.id === item.dataset.id);
  if (!n) return;
  if (n.unread) {
    n.unread = false;
    fanClearBadge(item);
    const unread = fanNotices.filter((x) => x.unread).length;
    fanStorage.set('fan_unread', unread);
    fanUpdateNavBadge(unread);
  }
  if (n.type === 'system' || n.type === 'research' || n.type === 'official') {
    await fanShowModal({
      title: n.title,
      content: `<p style="font-size:13.5px;line-height:1.8;color:var(--fan-text-2)">${fanEscapeHtml(n.text)}</p>`,
      showCancel: false,
      confirmText: '知道了',
    });
    return;
  }
  if (n.type === 'invite' || n.type === 'answer') {
    location.href = 'question.html?id=q1';
    return;
  }
  if (n.type === 'follow') {
    location.href = 'user.html';
    return;
  }
  fanShowToast('已读', { type: 'success' });
});

/* ---------- 顶栏 ---------- */
header.addEventListener('click', async (e) => {
  if (e.target.closest('[data-act="archive"]')) {
    fanShowToast('暂无需要归档的消息', { type: 'info' });
    return;
  }
  if (e.target.closest('[data-act="new-chat"]')) {
    fanShowToast('发起新消息功能即将上线', { type: 'info' });
  }
});

/* ---------- 启动 ---------- */
fanLoadNotices();
