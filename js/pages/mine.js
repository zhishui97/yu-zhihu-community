/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 我的页（知乎暗色还原）
   漫画封面 / 头像与数据 / 会员卡 / 灵感·创作等 Tab /
   创作筛选 / 内容卡片 / 分享与侧边抽屉
   ============================================================ */

import { fetchUser } from '../api.js';
import {
  initPage,
  svgOf,
  mountDrawer,
  showModal,
  showToast,
  renderEmpty,
  renderError,
} from '../components.js';
import { storage, formatNumber, formatTime, escapeHtml, copyText } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main, header } = initPage({
  navActive: 'mine',
  headerCustom: `
    <div class="fan-me-top">
      <button type="button" class="fan-me-menu" data-act="menu" aria-label="打开菜单">
        ${svgOf('menu')}<span class="fan-me-menu__dot" aria-hidden="true"></span>
      </button>
      <div class="fan-me-pills">
        <button type="button" class="fan-me-pill" data-goto="publish.html">
          ${svgOf('edit')}<span>创作中心</span>
        </button>
        <button type="button" class="fan-me-pill fan-me-pill--zhi" data-act="zhilink">ZhiLink</button>
      </div>
      <div class="fan-me-top__actions">
        <button type="button" class="fan-zh-icon-btn" data-goto="search.html" aria-label="搜索">${svgOf('search')}</button>
        <button type="button" class="fan-zh-icon-btn" data-act="share" aria-label="分享主页">${svgOf('share')}</button>
      </div>
    </div>`,
});
header.classList.add('fan-header--overlay');
main.classList.add('fan-main--flush');

const toggleDrawer = mountDrawer();
header.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="menu"]')) {
    toggleDrawer(true);
    return;
  }
  if (e.target.closest('[data-act="share"]')) {
    copyText(location.href).then(() => showToast('主页链接已复制', { type: 'success' }));
    return;
  }
  if (e.target.closest('[data-act="zhilink"]')) {
    showToast('ZhiLink 功能即将上线', { type: 'info' });
  }
});

/* ---------- 状态 ---------- */
let meData = null;
let activeTab = 'creation';
let activeFilter = 'all';
let followQuestion = false;

const TABS = [
  { key: 'idea', label: '灵感' },
  { key: 'creation', label: '创作' },
  { key: 'comment', label: '评论' },
  { key: 'agree', label: '赞同' },
  { key: 'favorite', label: '收藏' },
  { key: 'follow', label: '关注' },
];

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'answers', label: '回答 1' },
  { key: 'questions', label: '提问 1' },
  { key: 'thoughts', label: '想法 0' },
  { key: 'articles', label: '文章 0' },
];

/* ---------- 骨架屏 ---------- */
function renderSkeleton() {
  main.innerHTML = `
    <section class="fan-me-hero fan-me-hero--loading">
      <div class="fan-me-hero__shade"></div>
      <div class="fan-me-avatar-wrap">
        <div class="fan-skeleton fan-skeleton--circle" style="width:92px;height:92px"></div>
      </div>
      <div class="fan-skeleton" style="width:150px;height:24px;margin:18px 0 0 16px"></div>
      <div class="fan-skeleton" style="width:240px;height:16px;margin:14px 0 0 16px"></div>
    </section>`;
}

/* ---------- 主渲染 ---------- */
function renderMine(me) {
  const avatar = me.avatarUrl || 'images/avatars/me.svg';
  const name = escapeHtml(me.name || '水亦未止');
  const bio = escapeHtml(me.bio || '');
  main.innerHTML = `
    <section class="fan-me-hero" aria-label="个人主页">
      <div class="fan-me-profile">
        <div class="fan-me-avatar-wrap">
          <img class="fan-me-avatar" src="${avatar}" alt="${name}的头像">
        </div>
        <div class="fan-me-stats">
          <div class="fan-me-stat"><b>${formatNumber(me.likes || 0)}</b><span>获赞</span></div>
          <div class="fan-me-stat"><b>${formatNumber(me.followers || 0)}</b><span>被关注</span></div>
          <div class="fan-me-stat"><b>${formatNumber(me.following || 0)}</b><span>关注</span></div>
        </div>
      </div>

      <div class="fan-me-name-row">
        <h2 class="fan-me-name">${name}
          ${me.verified ? `<span class="fan-me-verified" aria-label="认证用户">${svgOf('check')}</span>` : ''}
        </h2>
        <button type="button" class="fan-me-edit" data-goto="settings.html">
          ${svgOf('edit')}<span>编辑资料</span>
        </button>
      </div>

      <p class="fan-me-bio">${bio}</p>

      <div class="fan-me-tags">
        <span class="fan-me-tag fan-me-tag--icon" aria-label="男">♂</span>
        <span class="fan-me-tag">${me.age || 22} 岁</span>
        <button type="button" class="fan-me-tag fan-me-tag--link" data-act="all-info">全部资料 ${svgOf('chevronRight')}</button>
      </div>
    </section>

    <section class="fan-me-members" aria-label="会员与最近浏览">
      <button type="button" class="fan-me-member" data-act="salt">
        <span class="fan-me-member__ribbon">最低0.3元/天</span>
        <span class="fan-me-member__icon fan-me-member__icon--salt">${svgOf('crown')}</span>
        <span class="fan-me-member__body"><b>开通盐选会员</b><i>20w+精彩故事</i></span>
      </button>
      <button type="button" class="fan-me-member" data-act="knowledge">
        <span class="fan-me-member__ribbon fan-me-member__ribbon--blue">首购3折起</span>
        <span class="fan-me-member__icon fan-me-member__icon--knowledge">${svgOf('diamond')}</span>
        <span class="fan-me-member__body"><b>开通知识会员</b><i>5000w+知识内容</i></span>
      </button>
      <button type="button" class="fan-me-member fan-me-member--recent" data-act="recent">
        <span class="fan-me-member__icon fan-me-member__icon--recent">${svgOf('clock')}</span>
        <span class="fan-me-member__body"><b>最近浏览</b><i>看过的内容</i></span>
      </button>
    </section>

    <nav class="fan-zh-tabs fan-me-tabs" id="meTabs" aria-label="我的内容分类">
      ${TABS.map((t) => `
        <button type="button" class="fan-zh-tab${t.key === activeTab ? ' is-active' : ''}" data-tab="${t.key}" role="tab" aria-selected="${t.key === activeTab}">${t.label}</button>`).join('')}
    </nav>

    <div class="fan-me-chiprow" id="meChips">
      ${FILTERS.map((f) => `
        <button type="button" class="fan-me-chip${f.key === activeFilter ? ' is-active' : ''}" data-filter="${f.key}">${f.label}</button>`).join('')}
    </div>

    <section class="fan-me-content" id="meContent" aria-live="polite"></section>`;

  renderContent();
  bindTabs();
  bindChips();
}

/* ---------- 内容卡片 ---------- */
function questionCard(q) {
  return `
  <article class="fan-me-post" data-id="${escapeHtml(q.id)}">
    <div class="fan-me-post__author">
      <img class="fan-me-post__avatar" src="images/avatars/me.svg" alt="">
      <div class="fan-me-post__who">
        <p class="fan-me-post__name">${escapeHtml(q.author || meData.name)}</p>
        <p class="fan-me-post__meta">${formatTime(q.time)} · 发起了提问</p>
      </div>
    </div>
    <h3 class="fan-me-post__title" data-goto="question.html?id=${encodeURIComponent(q.id)}" role="link" tabindex="0">${escapeHtml(q.title)}</h3>
    <p class="fan-me-post__reads">${formatNumber(q.reads || 0)} 阅读</p>
    <div class="fan-me-post__actions">
      <button type="button" class="fan-me-post__act" data-goto="answer.html">${svgOf('edit')}<span>写回答</span></button>
      <button type="button" class="fan-me-post__act" data-act="invite">${svgOf('users')}<span>邀请</span></button>
      <button type="button" class="fan-me-post__act${followQuestion ? ' is-active' : ''}" data-act="follow-question">${svgOf(followQuestion ? 'check' : 'plus')}<span>${followQuestion ? '已关注' : '关注问题'}</span></button>
      <button type="button" class="fan-me-post__more" data-act="post-more" aria-label="更多">${svgOf('more')}</button>
    </div>
  </article>`;
}

function answerCard(a) {
  return `
  <article class="fan-me-post">
    <div class="fan-me-post__author">
      <img class="fan-me-post__avatar" src="images/avatars/me.svg" alt="">
      <div class="fan-me-post__who">
        <p class="fan-me-post__name">${escapeHtml(meData.name)}</p>
        <p class="fan-me-post__meta">${formatTime(a.time)} · 回答了问题</p>
      </div>
    </div>
    <p class="fan-me-post__qtitle">${escapeHtml(a.questionTitle)}</p>
    <p class="fan-me-post__excerpt">${escapeHtml(a.excerpt)}</p>
    <p class="fan-me-post__reads">${formatNumber(a.likes || 0)} 赞同</p>
  </article>`;
}

function favoritesList() {
  const list = meData.myFavorites || [];
  if (!list.length) return null;
  return list.map((f) => `
    <article class="fan-me-post">
      <h3 class="fan-me-post__title" data-goto="question.html?id=${encodeURIComponent(f.id)}" role="link" tabindex="0">${escapeHtml(f.title)}</h3>
      <p class="fan-me-post__meta">${escapeHtml(f.author)} · ${formatTime(f.time)}</p>
    </article>`).join('');
}

function renderContent() {
  const contentEl = document.getElementById('meContent');
  if (!contentEl || !meData) return;

  if (activeTab === 'creation') {
    const q = (meData.myQuestions || [])[0];
    const a = (meData.myAnswers || [])[0];
    let html = '';
    if (activeFilter === 'all') {
      /* 截图中的「全部」只展示这条提问，回答在「回答 1」筛选中查看 */
      html = q ? questionCard(q) : (a ? answerCard(a) : '');
    } else if (activeFilter === 'questions') {
      html = q ? questionCard(q) : '';
    } else if (activeFilter === 'answers') {
      html = a ? answerCard(a) : '';
    }
    if (!html) {
      contentEl.innerHTML = '';
      contentEl.appendChild(renderEmpty({ title: '这里还没有内容', desc: '去发布页写下你的第一个想法吧' }));
      return;
    }
    contentEl.innerHTML = `${html}<p class="fan-me-end">- 没有更多了 -</p>`;
    return;
  }

  if (activeTab === 'favorite') {
    const html = favoritesList();
    if (html) {
      contentEl.innerHTML = `${html}<p class="fan-me-end">- 没有更多了 -</p>`;
    } else {
      contentEl.innerHTML = '';
      contentEl.appendChild(renderEmpty({ title: '还没有收藏内容', desc: '遇到喜欢的回答，记得点个收藏' }));
    }
    return;
  }

  const labels = { idea: '灵感', comment: '评论', agree: '赞同', follow: '关注' };
  contentEl.innerHTML = '';
  contentEl.appendChild(renderEmpty({
    title: `还没有${labels[activeTab] || ''}内容`,
    desc: '多去首页看看，会有新的发现',
  }));
}

/* ---------- Tab / 筛选 ---------- */
function bindTabs() {
  const tabsEl = document.getElementById('meTabs');
  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn || btn.dataset.tab === activeTab) return;
    activeTab = btn.dataset.tab;
    tabsEl.querySelectorAll('[data-tab]').forEach((b) => {
      const active = b.dataset.tab === activeTab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.getElementById('meChips').hidden = activeTab !== 'creation';
    renderContent();
  });
}

function bindChips() {
  const chipsEl = document.getElementById('meChips');
  chipsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn || btn.dataset.filter === activeFilter) return;
    activeFilter = btn.dataset.filter;
    chipsEl.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderContent();
  });
}

/* ---------- 内容交互 ---------- */
main.addEventListener('click', async (e) => {
  const member = e.target.closest('[data-act="salt"], [data-act="knowledge"], [data-act="recent"]');
  if (member) {
    const act = member.dataset.act;
    if (act === 'recent') {
      showToast('最近浏览：你还没有看过内容', { type: 'info' });
      return;
    }
    await showModal({
      title: act === 'salt' ? '盐选会员' : '知识会员',
      content: `<p style="font-size:13.5px;line-height:1.8;color:var(--fan-text-2)">${act === 'salt' ? '20w+ 精彩故事，最低 0.3 元/天。' : '5000w+ 知识内容，首购 3 折起。'}演示项目暂未接入支付。</p>`,
      confirmText: '知道了',
      showCancel: false,
    });
    return;
  }

  if (e.target.closest('[data-act="all-info"]')) {
    const me = meData;
    await showModal({
      title: '全部资料',
      content: `<div class="fan-me-info"><p>昵称：${escapeHtml(me.name)}</p><p>性别：男</p><p>年龄：${me.age || 22} 岁</p><p>学校：${escapeHtml(me.school || '大连东软信息学院')}</p><p>专业：${escapeHtml(me.major || '软件工程')}</p></div>`,
      showCancel: false,
      confirmText: '知道了',
    });
    return;
  }

  if (e.target.closest('[data-act="invite"]')) {
    showToast('邀请链接已复制', { type: 'success' });
    return;
  }

  if (e.target.closest('[data-act="follow-question"]')) {
    followQuestion = !followQuestion;
    const btn = e.target.closest('[data-act="follow-question"]');
    btn.classList.toggle('is-active', followQuestion);
    btn.innerHTML = `${svgOf(followQuestion ? 'check' : 'plus')}<span>${followQuestion ? '已关注' : '关注问题'}</span>`;
    showToast(followQuestion ? '已关注该问题' : '已取消关注', { type: followQuestion ? 'success' : 'info' });
    return;
  }

  if (e.target.closest('[data-act="post-more"]')) {
    showToast('更多操作：编辑 / 删除 / 分享', { type: 'info' });
  }
});

/* ---------- 启动 ---------- */
async function init() {
  renderSkeleton();
  try {
    const data = await fetchUser();
    meData = {
      ...data.me,
      myQuestions: data.myQuestions || [],
      myAnswers: data.myAnswers || [],
      myFavorites: data.myFavorites || [],
      ...storage.get('fan_profile', {}),
    };
    renderMine(meData);
  } catch (err) {
    main.innerHTML = '';
    main.appendChild(renderError(err.message, init));
  }
}
init();
