/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 我的页（知乎暗色还原）
   漫画封面 / 头像与数据 / 会员卡 / 灵感·创作等 Tab /
   创作筛选 / 内容卡片 / 分享与侧边抽屉
   ============================================================ */

import { fanFetchUser } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanMountDrawer,
  fanShowModal,
  fanShowToast,
  fanRenderEmpty,
  fanRenderError,
} from '../components.js';
import { fanStorage, fanFormatNumber, fanFormatTime, fanEscapeHtml, fanCopyText } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main, header } = fanInitPage({
  navActive: 'mine',
  headerCustom: `
    <div class="fan-me-top">
      <button type="button" class="fan-me-menu" data-act="menu" aria-label="打开菜单">
        ${fanSvgOf('menu')}<span class="fan-me-menu__dot" aria-hidden="true"></span>
      </button>
      <div class="fan-me-pills">
        <button type="button" class="fan-me-pill" data-goto="publish.html">
          ${fanSvgOf('edit')}<span>创作中心</span>
        </button>
        <button type="button" class="fan-me-pill fan-me-pill--zhi" data-act="zhilink">ZhiLink</button>
      </div>
      <div class="fan-me-top__actions">
        <button type="button" class="fan-zh-icon-btn" data-goto="search.html" aria-label="搜索">${fanSvgOf('search')}</button>
        <button type="button" class="fan-zh-icon-btn" data-act="share" aria-label="分享主页">${fanSvgOf('share')}</button>
      </div>
    </div>`,
});
header.classList.add('fan-header--overlay');
main.classList.add('fan-main--flush');

const fanToggleDrawer = fanMountDrawer();
header.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="menu"]')) {
    fanToggleDrawer(true);
    return;
  }
  if (e.target.closest('[data-act="share"]')) {
    fanCopyText(location.href).then(() => fanShowToast('主页链接已复制', { type: 'success' }));
    return;
  }
  if (e.target.closest('[data-act="zhilink"]')) {
    fanShowToast('ZhiLink 功能即将上线', { type: 'info' });
  }
});

/* ---------- 状态 ---------- */
let fanMeData = null;
let fanActiveTab = 'creation';
let fanActiveFilter = 'all';
let fanFollowQuestion = false;

const fanTabs = [
  { key: 'idea', label: '灵感' },
  { key: 'creation', label: '创作' },
  { key: 'comment', label: '评论' },
  { key: 'agree', label: '赞同' },
  { key: 'favorite', label: '收藏' },
  { key: 'follow', label: '关注' },
];

const fanFilters = [
  { key: 'all', label: '全部' },
  { key: 'answers', label: '回答 1' },
  { key: 'questions', label: '提问 1' },
  { key: 'thoughts', label: '想法 0' },
  { key: 'articles', label: '文章 0' },
];

/* ---------- 骨架屏 ---------- */
function fanRenderSkeleton() {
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
function fanRenderMine(me) {
  const avatar = me.avatarUrl || 'images/avatars/me.svg';
  const name = fanEscapeHtml(me.name || '水亦未止');
  const bio = fanEscapeHtml(me.bio || '');
  main.innerHTML = `
    <section class="fan-me-hero" aria-label="个人主页">
      <div class="fan-me-profile">
        <div class="fan-me-avatar-wrap">
          <img class="fan-me-avatar" src="${avatar}" alt="${name}的头像">
        </div>
        <div class="fan-me-stats">
          <div class="fan-me-stat"><b>${fanFormatNumber(me.likes || 0)}</b><span>获赞</span></div>
          <div class="fan-me-stat"><b>${fanFormatNumber(me.followers || 0)}</b><span>被关注</span></div>
          <div class="fan-me-stat"><b>${fanFormatNumber(me.following || 0)}</b><span>关注</span></div>
        </div>
      </div>

      <div class="fan-me-name-row">
        <h2 class="fan-me-name">${name}
          ${me.verified ? `<span class="fan-me-verified" aria-label="认证用户">${fanSvgOf('check')}</span>` : ''}
        </h2>
        <button type="button" class="fan-me-edit" data-goto="settings.html">
          ${fanSvgOf('edit')}<span>编辑资料</span>
        </button>
      </div>

      <p class="fan-me-bio">${bio}</p>

      <div class="fan-me-tags">
        <span class="fan-me-tag fan-me-tag--icon" aria-label="男">♂</span>
        <span class="fan-me-tag">${me.age || 22} 岁</span>
        <button type="button" class="fan-me-tag fan-me-tag--link" data-act="all-info">全部资料 ${fanSvgOf('chevronRight')}</button>
      </div>
    </section>

    <section class="fan-me-members" aria-label="会员与最近浏览">
      <button type="button" class="fan-me-member" data-act="salt">
        <span class="fan-me-member__ribbon">最低0.3元/天</span>
        <span class="fan-me-member__icon fan-me-member__icon--salt">${fanSvgOf('crown')}</span>
        <span class="fan-me-member__body"><b>开通盐选会员</b><i>20w+精彩故事</i></span>
      </button>
      <button type="button" class="fan-me-member" data-act="knowledge">
        <span class="fan-me-member__ribbon fan-me-member__ribbon--blue">首购3折起</span>
        <span class="fan-me-member__icon fan-me-member__icon--knowledge">${fanSvgOf('diamond')}</span>
        <span class="fan-me-member__body"><b>开通知识会员</b><i>5000w+知识内容</i></span>
      </button>
      <button type="button" class="fan-me-member fan-me-member--recent" data-act="recent">
        <span class="fan-me-member__icon fan-me-member__icon--recent">${fanSvgOf('clock')}</span>
        <span class="fan-me-member__body"><b>最近浏览</b><i>看过的内容</i></span>
      </button>
    </section>

    <nav class="fan-zh-tabs fan-me-tabs" id="fanMeTabs" aria-label="我的内容分类">
      ${fanTabs.map((t) => `
        <button type="button" class="fan-zh-tab${t.key === fanActiveTab ? ' is-active' : ''}" data-tab="${t.key}" role="tab" aria-selected="${t.key === fanActiveTab}">${t.label}</button>`).join('')}
    </nav>

    <div class="fan-me-chiprow" id="fanMeChips">
      ${fanFilters.map((f) => `
        <button type="button" class="fan-me-chip${f.key === fanActiveFilter ? ' is-active' : ''}" data-filter="${f.key}">${f.label}</button>`).join('')}
    </div>

    <section class="fan-me-content" id="fanMeContent" aria-live="polite"></section>`;

  fanRenderContent();
  fanBindTabs();
  fanBindChips();
}

/* ---------- 内容卡片 ---------- */
function fanQuestionCard(q) {
  return `
  <article class="fan-me-post" data-id="${fanEscapeHtml(q.id)}">
    <div class="fan-me-post__author">
      <img class="fan-me-post__avatar" src="images/avatars/me.svg" alt="">
      <div class="fan-me-post__who">
        <p class="fan-me-post__name">${fanEscapeHtml(q.author || fanMeData.name)}</p>
        <p class="fan-me-post__meta">${fanFormatTime(q.time)} · 发起了提问</p>
      </div>
    </div>
    <h3 class="fan-me-post__title" data-goto="question.html?id=${encodeURIComponent(q.id)}" role="link" tabindex="0">${fanEscapeHtml(q.title)}</h3>
    <p class="fan-me-post__reads">${fanFormatNumber(q.reads || 0)} 阅读</p>
    <div class="fan-me-post__actions">
      <button type="button" class="fan-me-post__act" data-goto="answer.html">${fanSvgOf('edit')}<span>写回答</span></button>
      <button type="button" class="fan-me-post__act" data-act="invite">${fanSvgOf('users')}<span>邀请</span></button>
      <button type="button" class="fan-me-post__act${fanFollowQuestion ? ' is-active' : ''}" data-act="follow-question">${fanSvgOf(fanFollowQuestion ? 'check' : 'plus')}<span>${fanFollowQuestion ? '已关注' : '关注问题'}</span></button>
      <button type="button" class="fan-me-post__more" data-act="post-more" aria-label="更多">${fanSvgOf('more')}</button>
    </div>
  </article>`;
}

function fanAnswerCard(a) {
  return `
  <article class="fan-me-post">
    <div class="fan-me-post__author">
      <img class="fan-me-post__avatar" src="images/avatars/me.svg" alt="">
      <div class="fan-me-post__who">
        <p class="fan-me-post__name">${fanEscapeHtml(fanMeData.name)}</p>
        <p class="fan-me-post__meta">${fanFormatTime(a.time)} · 回答了问题</p>
      </div>
    </div>
    <p class="fan-me-post__qtitle">${fanEscapeHtml(a.questionTitle)}</p>
    <p class="fan-me-post__excerpt">${fanEscapeHtml(a.excerpt)}</p>
    <p class="fan-me-post__reads">${fanFormatNumber(a.likes || 0)} 赞同</p>
  </article>`;
}

function fanFavoritesList() {
  const list = fanMeData.myFavorites || [];
  if (!list.length) return null;
  return list.map((f) => `
    <article class="fan-me-post">
      <h3 class="fan-me-post__title" data-goto="question.html?id=${encodeURIComponent(f.id)}" role="link" tabindex="0">${fanEscapeHtml(f.title)}</h3>
      <p class="fan-me-post__meta">${fanEscapeHtml(f.author)} · ${fanFormatTime(f.time)}</p>
    </article>`).join('');
}

function fanRenderContent() {
  const contentEl = document.getElementById('fanMeContent');
  if (!contentEl || !fanMeData) return;

  if (fanActiveTab === 'creation') {
    const q = (fanMeData.myQuestions || [])[0];
    const a = (fanMeData.myAnswers || [])[0];
    let html = '';
    if (fanActiveFilter === 'all') {
      /* 截图中的「全部」只展示这条提问，回答在「回答 1」筛选中查看 */
      html = q ? fanQuestionCard(q) : (a ? fanAnswerCard(a) : '');
    } else if (fanActiveFilter === 'questions') {
      html = q ? fanQuestionCard(q) : '';
    } else if (fanActiveFilter === 'answers') {
      html = a ? fanAnswerCard(a) : '';
    }
    if (!html) {
      contentEl.innerHTML = '';
      contentEl.appendChild(fanRenderEmpty({ title: '这里还没有内容', desc: '去发布页写下你的第一个想法吧' }));
      return;
    }
    contentEl.innerHTML = `${html}<p class="fan-me-end">- 没有更多了 -</p>`;
    return;
  }

  if (fanActiveTab === 'favorite') {
    const html = fanFavoritesList();
    if (html) {
      contentEl.innerHTML = `${html}<p class="fan-me-end">- 没有更多了 -</p>`;
    } else {
      contentEl.innerHTML = '';
      contentEl.appendChild(fanRenderEmpty({ title: '还没有收藏内容', desc: '遇到喜欢的回答，记得点个收藏' }));
    }
    return;
  }

  const labels = { idea: '灵感', comment: '评论', agree: '赞同', follow: '关注' };
  contentEl.innerHTML = '';
  contentEl.appendChild(fanRenderEmpty({
    title: `还没有${labels[fanActiveTab] || ''}内容`,
    desc: '多去首页看看，会有新的发现',
  }));
}

/* ---------- Tab / 筛选 ---------- */
function fanBindTabs() {
  const tabsEl = document.getElementById('fanMeTabs');
  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn || btn.dataset.tab === fanActiveTab) return;
    fanActiveTab = btn.dataset.tab;
    tabsEl.querySelectorAll('[data-tab]').forEach((b) => {
      const active = b.dataset.tab === fanActiveTab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.getElementById('fanMeChips').hidden = fanActiveTab !== 'creation';
    fanRenderContent();
  });
}

function fanBindChips() {
  const chipsEl = document.getElementById('fanMeChips');
  chipsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn || btn.dataset.filter === fanActiveFilter) return;
    fanActiveFilter = btn.dataset.filter;
    chipsEl.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    fanRenderContent();
  });
}

/* ---------- 内容交互 ---------- */
main.addEventListener('click', async (e) => {
  const member = e.target.closest('[data-act="salt"], [data-act="knowledge"], [data-act="recent"]');
  if (member) {
    const act = member.dataset.act;
    if (act === 'recent') {
      fanShowToast('最近浏览：你还没有看过内容', { type: 'info' });
      return;
    }
    await fanShowModal({
      title: act === 'salt' ? '盐选会员' : '知识会员',
      content: `<p style="font-size:13.5px;line-height:1.8;color:var(--fan-text-2)">${act === 'salt' ? '20w+ 精彩故事，最低 0.3 元/天。' : '5000w+ 知识内容，首购 3 折起。'}演示项目暂未接入支付。</p>`,
      confirmText: '知道了',
      showCancel: false,
    });
    return;
  }

  if (e.target.closest('[data-act="all-info"]')) {
    const me = fanMeData;
    await fanShowModal({
      title: '全部资料',
      content: `<div class="fan-me-info"><p>昵称：${fanEscapeHtml(me.name)}</p><p>性别：男</p><p>年龄：${me.age || 22} 岁</p><p>学校：${fanEscapeHtml(me.school || '大连东软信息学院')}</p><p>专业：${fanEscapeHtml(me.major || '软件工程')}</p></div>`,
      showCancel: false,
      confirmText: '知道了',
    });
    return;
  }

  if (e.target.closest('[data-act="invite"]')) {
    fanShowToast('邀请链接已复制', { type: 'success' });
    return;
  }

  if (e.target.closest('[data-act="follow-question"]')) {
    fanFollowQuestion = !fanFollowQuestion;
    const btn = e.target.closest('[data-act="follow-question"]');
    btn.classList.toggle('is-active', fanFollowQuestion);
    btn.innerHTML = `${fanSvgOf(fanFollowQuestion ? 'check' : 'plus')}<span>${fanFollowQuestion ? '已关注' : '关注问题'}</span>`;
    fanShowToast(fanFollowQuestion ? '已关注该问题' : '已取消关注', { type: fanFollowQuestion ? 'success' : 'info' });
    return;
  }

  if (e.target.closest('[data-act="post-more"]')) {
    fanShowToast('更多操作：编辑 / 删除 / 分享', { type: 'info' });
  }
});

/* ---------- 启动 ---------- */
async function fanInit() {
  fanRenderSkeleton();
  try {
    const data = await fanFetchUser();
    fanMeData = {
      ...data.me,
      myQuestions: data.myQuestions || [],
      myAnswers: data.myAnswers || [],
      myFavorites: data.myFavorites || [],
      ...fanStorage.get('fan_profile', {}),
    };
    fanRenderMine(fanMeData);
  } catch (err) {
    main.innerHTML = '';
    main.appendChild(fanRenderError(err.message, fanInit));
  }
}
fanInit();
