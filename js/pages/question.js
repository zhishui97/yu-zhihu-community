/* 24002120314 樊博 · 2026-12-04 */
/* ============================================================
   彧（yù）· 问题详情页
   问题卡片 / 关注问题与作者 / 回答富文本折叠 / 评论展开
   点赞粒子 / 收藏 / 分享 / 底部写回答栏 / 返回顶部
   ============================================================ */

import { fanFetchQuestionDetail } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanAvatar,
  fanBindLike,
  fanBindShare,
  fanBindComments,
  fanBindRichFold,
  fanRenderComments,
  fanRenderError,
  fanMountBackTop,
  fanShowToast,
} from '../components.js';
import { fanStorage, fanFormatNumber, fanFormatTime, fanEscapeHtml, fanGetQueryParam } from '../utils.js';

const fanQid = fanGetQueryParam('id') || 'q1';

/* ---------- 页面骨架：返回头部 + 无底部导航（自定义底栏） ---------- */
const { main } = fanInitPage({ back: true, nav: false, title: '问题详情' });

main.innerHTML = `
  <section id="fanQuestionCard" aria-label="问题内容"></section>
  <section class="fan-answers" id="fanAnswerList" aria-label="回答列表"></section>`;

/* ---------- 底部写回答操作栏 ---------- */
const fanBookmarked = fanStorage.get('fan_bookmarks', []).includes(fanQid);
const fanQbar = document.createElement('div');
fanQbar.className = 'fan-qbar';
fanQbar.innerHTML = `
  <div class="fan-qbar__inner">
    <button type="button" class="fan-qbar__write" data-goto="answer.html" aria-label="写下你的回答">
      ${fanSvgOf('edit', 'fan-icon')}<span>写下你的回答…</span>
    </button>
    <button type="button" class="fan-qbar__act" data-act="like" data-id="${fanQid}" data-liked="0" data-count="1268" aria-pressed="false" aria-label="赞同问题">
      <span data-like-icon>${fanSvgOf('heart')}</span><span data-like-count>1268</span>
    </button>
    <button type="button" class="fan-qbar__act${fanBookmarked ? ' is-active' : ''}" data-act="bookmark" aria-label="收藏问题">
      ${fanSvgOf('bookmark', 'fan-icon')}<span>${fanBookmarked ? '已收藏' : '收藏'}</span>
    </button>
    <button type="button" class="fan-qbar__act" data-act="share" aria-label="分享问题">
      ${fanSvgOf('share', 'fan-icon')}<span>分享</span>
    </button>
  </div>`;
document.body.appendChild(fanQbar);

/* 操作栏交互：收藏 / 写回答跳转 */
fanQbar.addEventListener('click', (e) => {
  const bm = e.target.closest('[data-act="bookmark"]');
  if (bm) {
    const list = fanStorage.get('fan_bookmarks', []);
    const has = list.includes(fanQid);
    fanStorage.set('fan_bookmarks', has ? list.filter((x) => x !== fanQid) : [...list, fanQid]);
    bm.classList.toggle('is-active', !has);
    bm.querySelector('span').textContent = has ? '收藏' : '已收藏';
    fanShowToast(has ? '已取消收藏' : '已收藏，可在个人中心查看', { type: has ? 'info' : 'success' });
    return;
  }
  const goto = e.target.closest('[data-goto]');
  if (goto) window.location.href = goto.dataset.goto;
});

/* ---------- 骨架屏 ---------- */
const fanQuestionSkeleton = `
  <article class="fan-card fan-qcard" aria-hidden="true">
    <div class="fan-skeleton" style="width:60%;height:14px"></div>
    <div class="fan-skeleton" style="width:100%;height:20px;margin-top:12px"></div>
    <div class="fan-skeleton" style="width:64%;height:20px;margin-top:10px"></div>
    <div class="fan-skeleton" style="width:100%;height:13px;margin-top:16px"></div>
    <div class="fan-skeleton" style="width:88%;height:13px;margin-top:8px"></div>
  </article>`;
const fanAnswerSkeleton = `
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
async function fanLoadQuestion() {
  const cardEl = document.getElementById('fanQuestionCard');
  const listEl = document.getElementById('fanAnswerList');
  cardEl.innerHTML = fanQuestionSkeleton;
  listEl.innerHTML = fanAnswerSkeleton.repeat(3);
  try {
    const data = await fanFetchQuestionDetail(fanQid);
    fanRenderQuestion(data.question);
    fanRenderAnswers(data.answers);
    fanAfterRender();
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderError(err.message, fanLoadQuestion));
  }
}

/* ---------- 问题卡片 ---------- */
function fanRenderQuestion(q) {
  const cardEl = document.getElementById('fanQuestionCard');
  cardEl.innerHTML = `
    <article class="fan-card fan-qcard">
      <div class="fan-qcard__tags">${q.tags.map((t) => `<span class="fan-tag"># ${fanEscapeHtml(t)}</span>`).join('')}</div>
      <h1 class="fan-qcard__title">${fanEscapeHtml(q.title)}</h1>
      <p class="fan-qcard__detail">${fanEscapeHtml(q.detail)}</p>
      <div class="fan-qcard__meta">
        <div class="fan-qcard__author">
          ${fanAvatar(q.author.name, q.author.seed, 34)}
          <div>
            <p class="fan-qcard__author-name">${fanEscapeHtml(q.author.name)}</p>
            <p class="fan-qcard__author-sub">${fanFormatTime(q.time)} · ${fanFormatNumber(q.viewCount)} 浏览 · ${fanFormatNumber(q.followCount)} 关注</p>
          </div>
        </div>
        <button type="button" class="fan-btn fan-btn--sm fan-btn--primary" data-act="follow" data-followed="0" aria-pressed="false">关注问题</button>
      </div>
    </article>`;
}

/* ---------- 回答列表 ---------- */
function fanRenderAnswers(answers) {
  const listEl = document.getElementById('fanAnswerList');
  listEl.innerHTML = `
    <div class="fan-answers__head">
      <h2 class="fan-answers__title">${answers.length} 个回答</h2>
      <button type="button" class="fan-answers__sort" data-act="sort" aria-label="排序方式">
        ${fanSvgOf('trendingUp', 'fan-icon')}默认排序${fanSvgOf('chevronDown', 'fan-icon')}
      </button>
    </div>
    ${answers.map(fanAnswerCardHTML).join('')}`;
}

function fanAnswerCardHTML(a, i) {
  const liked = fanStorage.get('fan_liked', []).includes(a.id);
  return `
  <article class="fan-card fan-answer" style="animation-delay:${i * 60}ms" data-id="${a.id}">
    <div class="fan-answer__head">
      ${fanAvatar(a.author.name, a.avatarSeed, 40)}
      <div class="fan-answer__who">
        <p class="fan-answer__name">${fanEscapeHtml(a.author.name)}</p>
        <p class="fan-answer__bio">${fanEscapeHtml(a.author.bio || '')}</p>
      </div>
      <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="follow-author" data-followed="0" aria-pressed="false">关注</button>
    </div>
    <div class="fan-rich-wrap">
      <div class="fan-rich">${a.content}</div>
      <button type="button" class="fan-fold-btn" data-fold hidden aria-expanded="false">
        <span data-fold-text>展开全文</span>${fanSvgOf('chevronDown', 'fan-icon')}
      </button>
    </div>
    <p class="fan-answer__time">发布于 ${fanFormatTime(a.time)}</p>
    <div class="fan-acts fan-answer__acts">
      <button type="button" class="fan-act${liked ? ' is-liked' : ''}" data-act="like" data-liked="${liked ? 1 : 0}" data-count="${a.likes}" aria-pressed="${liked}" aria-label="赞同这个回答">
        <span class="fan-act__icon" data-like-icon>${fanSvgOf(liked ? 'heartFill' : 'heart')}</span>
        <span class="fan-act__count" data-like-count>${fanFormatNumber(a.likes)}</span>
      </button>
      <button type="button" class="fan-act" data-act="toggle-comments" aria-expanded="false" aria-label="查看评论">
        ${fanSvgOf('comment', 'fan-icon')}<span>${a.comments.length} 条评论</span>
      </button>
      <button type="button" class="fan-act" data-act="share" aria-label="分享这个回答">${fanSvgOf('share', 'fan-icon')}</button>
    </div>
    <div class="fan-answer__comments is-hidden" aria-label="评论区">
      ${fanRenderComments(a.comments)}
      <div class="fan-comment-form">
        <input type="text" class="fan-comment-form__input" data-comment-input placeholder="友善评论，理性发言" aria-label="写下你的评论" maxlength="200" autocomplete="off">
        <button type="button" class="fan-comment-form__send" data-comment-send aria-label="发送评论">${fanSvgOf('send', 'fan-icon')}</button>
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
    fanShowToast(nowFollowed ? '已关注该问题' : '已取消关注', { type: nowFollowed ? 'success' : 'info' });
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
    fanShowToast(nowFollowed ? '已关注该作者' : '已取消关注', { type: nowFollowed ? 'success' : 'info' });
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
  if (sortBtn) fanShowToast('当前为默认排序（按热度）', { type: 'info' });
});

/* ---------- 渲染后绑定公共组件 ---------- */
function fanAfterRender() {
  fanBindRichFold(main, 200);
  fanBindLike(main, fanPersistLike);
  fanBindLike(fanQbar, fanPersistLike);
  fanBindShare(main);
  fanBindShare(fanQbar);
  fanBindComments(main);
  fanMountBackTop({ noNav: true });
}

function fanPersistLike(liked, btn) {
  const id = btn.closest('[data-id]')?.dataset.id || fanQid;
  const likedList = fanStorage.get('fan_liked', []);
  fanStorage.set('fan_liked', liked ? [...likedList, id] : likedList.filter((x) => x !== id));
  fanShowToast(liked ? '感谢你的赞同' : '已取消赞同', { type: liked ? 'success' : 'info' });
}

/* ---------- 启动 ---------- */
fanLoadQuestion();
