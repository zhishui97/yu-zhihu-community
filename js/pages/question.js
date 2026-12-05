/* 24002120314 樊博 · 2026-12-04 */
/* ============================================================
   彧（yù）· 问题详情页
   问题卡片 / 关注问题与作者 / 回答富文本折叠 / 评论展开
   点赞粒子 / 收藏 / 分享 / 底部写回答栏 / 返回顶部
   ============================================================ */

import { fetchQuestionDetail } from '../api.js';
import {
  initPage,
  svgOf,
  fanAvatar,
  bindLike,
  bindShare,
  bindComments,
  bindRichFold,
  renderComments,
  renderError,
  mountBackTop,
  showToast,
} from '../components.js';
import { storage, formatNumber, formatTime, escapeHtml, getQueryParam } from '../utils.js';

const qid = getQueryParam('id') || 'q1';

/* ---------- 页面骨架：返回头部 + 无底部导航（自定义底栏） ---------- */
const { main } = initPage({ back: true, nav: false, title: '问题详情' });

main.innerHTML = `
  <section id="questionCard" aria-label="问题内容"></section>
  <section class="fan-answers" id="answerList" aria-label="回答列表"></section>`;

/* ---------- 底部写回答操作栏 ---------- */
const bookmarked = storage.get('fan_bookmarks', []).includes(qid);
const qbar = document.createElement('div');
qbar.className = 'fan-qbar';
qbar.innerHTML = `
  <div class="fan-qbar__inner">
    <button type="button" class="fan-qbar__write" data-goto="answer.html" aria-label="写下你的回答">
      ${svgOf('edit', 'fan-icon')}<span>写下你的回答…</span>
    </button>
    <button type="button" class="fan-qbar__act" data-act="like" data-id="${qid}" data-liked="0" data-count="1268" aria-pressed="false" aria-label="赞同问题">
      <span data-like-icon>${svgOf('heart')}</span><span data-like-count>1268</span>
    </button>
    <button type="button" class="fan-qbar__act${bookmarked ? ' is-active' : ''}" data-act="bookmark" aria-label="收藏问题">
      ${svgOf('bookmark', 'fan-icon')}<span>${bookmarked ? '已收藏' : '收藏'}</span>
    </button>
    <button type="button" class="fan-qbar__act" data-act="share" aria-label="分享问题">
      ${svgOf('share', 'fan-icon')}<span>分享</span>
    </button>
  </div>`;
document.body.appendChild(qbar);

/* 操作栏交互：收藏 / 写回答跳转 */
qbar.addEventListener('click', (e) => {
  const bm = e.target.closest('[data-act="bookmark"]');
  if (bm) {
    const list = storage.get('fan_bookmarks', []);
    const has = list.includes(qid);
    storage.set('fan_bookmarks', has ? list.filter((x) => x !== qid) : [...list, qid]);
    bm.classList.toggle('is-active', !has);
    bm.querySelector('span').textContent = has ? '收藏' : '已收藏';
    showToast(has ? '已取消收藏' : '已收藏，可在个人中心查看', { type: has ? 'info' : 'success' });
    return;
  }
  const goto = e.target.closest('[data-goto]');
  if (goto) window.location.href = goto.dataset.goto;
});

/* ---------- 骨架屏 ---------- */
const QUESTION_SKELETON = `
  <article class="fan-card fan-qcard" aria-hidden="true">
    <div class="fan-skeleton" style="width:60%;height:14px"></div>
    <div class="fan-skeleton" style="width:100%;height:20px;margin-top:12px"></div>
    <div class="fan-skeleton" style="width:64%;height:20px;margin-top:10px"></div>
    <div class="fan-skeleton" style="width:100%;height:13px;margin-top:16px"></div>
    <div class="fan-skeleton" style="width:88%;height:13px;margin-top:8px"></div>
  </article>`;
const ANSWER_SKELETON = `
  <article class="fan-card fan-answer" aria-hidden="true">
    <div class="fan-answer__head">
      <div class="fan-skeleton fan-skeleton--circle" style="width:40px;height:40px"></div>
      <div style="flex:1">
        <div class="fan-skeleton" style="width:90px;height:13px"></div>
        <div class="fan-skeleton" style="width:140px;height:11px;margin-top:6px"></div>
      </div>
    </div>
    <div class="fan-skeleton" style="width:100%;height:13px"></div>
    <div class="fan-skeleton" style="width:94%;height:13px;margin-top:8px"></div>
    <div class="fan-skeleton" style="width:72%;height:13px;margin-top:8px"></div>
  </article>`;

/* ---------- 数据加载 ---------- */
async function loadQuestion() {
  const cardEl = document.getElementById('questionCard');
  const listEl = document.getElementById('answerList');
  cardEl.innerHTML = QUESTION_SKELETON;
  listEl.innerHTML = ANSWER_SKELETON.repeat(3);
  try {
    const data = await fetchQuestionDetail(qid);
    renderQuestion(data.question);
    renderAnswers(data.answers);
    afterRender();
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(renderError(err.message, loadQuestion));
  }
}

/* ---------- 问题卡片 ---------- */
function renderQuestion(q) {
  const cardEl = document.getElementById('questionCard');
  cardEl.innerHTML = `
    <article class="fan-card fan-qcard">
      <div class="fan-qcard__tags">${q.tags.map((t) => `<span class="fan-tag"># ${escapeHtml(t)}</span>`).join('')}</div>
      <h1 class="fan-qcard__title">${escapeHtml(q.title)}</h1>
      <p class="fan-qcard__detail">${escapeHtml(q.detail)}</p>
      <div class="fan-qcard__meta">
        <div class="fan-qcard__author">
          ${fanAvatar(q.author.name, q.author.seed, 34)}
          <div>
            <p class="fan-qcard__author-name">${escapeHtml(q.author.name)}</p>
            <p class="fan-qcard__author-sub">${formatTime(q.time)} · ${formatNumber(q.viewCount)} 浏览 · ${formatNumber(q.followCount)} 关注</p>
          </div>
        </div>
        <button type="button" class="fan-btn fan-btn--sm fan-btn--primary" data-act="follow" data-followed="0" aria-pressed="false">关注问题</button>
      </div>
    </article>`;
}

/* ---------- 回答列表 ---------- */
function renderAnswers(answers) {
  const listEl = document.getElementById('answerList');
  listEl.innerHTML = `
    <div class="fan-answers__head">
      <h2 class="fan-answers__title">${answers.length} 个回答</h2>
      <button type="button" class="fan-answers__sort" data-act="sort" aria-label="排序方式">
        ${svgOf('trendingUp', 'fan-icon')}默认排序${svgOf('chevronDown', 'fan-icon')}
      </button>
    </div>
    ${answers.map(answerCardHTML).join('')}`;
}

function answerCardHTML(a, i) {
  const liked = storage.get('fan_liked', []).includes(a.id);
  return `
  <article class="fan-card fan-answer" style="animation-delay:${i * 60}ms" data-id="${a.id}">
    <div class="fan-answer__head">
      ${fanAvatar(a.author.name, a.avatarSeed, 40)}
      <div class="fan-answer__who">
        <p class="fan-answer__name">${escapeHtml(a.author.name)}</p>
        <p class="fan-answer__bio">${escapeHtml(a.author.bio || '')}</p>
      </div>
      <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="follow-author" data-followed="0" aria-pressed="false">关注</button>
    </div>
    <div class="fan-rich-wrap">
      <div class="fan-rich">${a.content}</div>
      <button type="button" class="fan-fold-btn" data-fold hidden aria-expanded="false">
        <span data-fold-text>展开全文</span>${svgOf('chevronDown', 'fan-icon')}
      </button>
    </div>
    <p class="fan-answer__time">发布于 ${formatTime(a.time)}</p>
    <div class="fan-acts fan-answer__acts">
      <button type="button" class="fan-act${liked ? ' is-liked' : ''}" data-act="like" data-liked="${liked ? 1 : 0}" data-count="${a.likes}" aria-pressed="${liked}" aria-label="赞同这个回答">
        <span class="fan-act__icon" data-like-icon>${svgOf(liked ? 'heartFill' : 'heart')}</span>
        <span class="fan-act__count" data-like-count>${formatNumber(a.likes)}</span>
      </button>
      <button type="button" class="fan-act" data-act="toggle-comments" aria-expanded="false" aria-label="查看评论">
        ${svgOf('comment', 'fan-icon')}<span>${a.comments.length} 条评论</span>
      </button>
      <button type="button" class="fan-act" data-act="share" aria-label="分享这个回答">${svgOf('share', 'fan-icon')}</button>
    </div>
    <div class="fan-answer__comments is-hidden" aria-label="评论区">
      ${renderComments(a.comments)}
      <div class="fan-comment-form">
        <input type="text" class="fan-comment-form__input" data-comment-input placeholder="友善评论，理性发言" aria-label="写下你的评论" maxlength="200" autocomplete="off">
        <button type="button" class="fan-comment-form__send" data-comment-send aria-label="发送评论">${svgOf('send', 'fan-icon')}</button>
      </div>
    </div>
  </article>`;
}

/* ---------- 页面级交互委托 ---------- */
main.addEventListener('click', (e) => {
  /* 关注问题 */
  const followBtn = e.target.closest('[data-act="follow"]');
  if (followBtn) {
    const wasFollowed = followBtn.dataset.followed === '1';
    const nowFollowed = !wasFollowed;
    followBtn.dataset.followed = nowFollowed ? '1' : '0';
    followBtn.classList.toggle('fan-btn--ghost', nowFollowed);
    followBtn.classList.toggle('fan-btn--primary', !nowFollowed);
    followBtn.textContent = nowFollowed ? '已关注' : '关注问题';
    showToast(nowFollowed ? '已关注该问题' : '已取消关注', { type: nowFollowed ? 'success' : 'info' });
    return;
  }
  /* 关注回答者 */
  const authorBtn = e.target.closest('[data-act="follow-author"]');
  if (authorBtn) {
    const wasFollowed = authorBtn.dataset.followed === '1';
    const nowFollowed = !wasFollowed;
    authorBtn.dataset.followed = nowFollowed ? '1' : '0';
    authorBtn.classList.toggle('fan-btn--primary', !nowFollowed);
    authorBtn.classList.toggle('fan-btn--ghost', nowFollowed);
    authorBtn.textContent = nowFollowed ? '已关注' : '关注';
    showToast(nowFollowed ? '已关注该作者' : '已取消关注', { type: nowFollowed ? 'success' : 'info' });
    return;
  }
  /* 展开 / 收起评论区 */
  const toggleBtn = e.target.closest('[data-act="toggle-comments"]');
  if (toggleBtn) {
    const wrap = toggleBtn.closest('.fan-answer').querySelector('.fan-answer__comments');
    const hidden = wrap.classList.toggle('is-hidden');
    toggleBtn.setAttribute('aria-expanded', String(!hidden));
    if (!hidden) wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }
  /* 排序（演示数据） */
  const sortBtn = e.target.closest('[data-act="sort"]');
  if (sortBtn) showToast('当前为默认排序（按热度）', { type: 'info' });
});

/* ---------- 渲染后绑定公共组件 ---------- */
function afterRender() {
  bindRichFold(main, 200);
  bindLike(main, persistLike);
  bindLike(qbar, persistLike);
  bindShare(main);
  bindShare(qbar);
  bindComments(main);
  mountBackTop({ noNav: true });
}

function persistLike(liked, btn) {
  const id = btn.closest('[data-id]')?.dataset.id || qid;
  const likedList = storage.get('fan_liked', []);
  storage.set('fan_liked', liked ? [...likedList, id] : likedList.filter((x) => x !== id));
  showToast(liked ? '感谢你的赞同' : '已取消赞同', { type: liked ? 'success' : 'info' });
}

/* ---------- 启动 ---------- */
loadQuestion();
