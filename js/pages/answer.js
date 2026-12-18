/* 24002120314 樊博 · 2026-12-04 · 回答内部详情 */
/* ============================================================
   彧（yù）· 回答详情页（知乎回答内部效果还原）
   问题标题 / 作者信息 / 赞同与听过 / 回答正文 /
   浮动下翻 / 评论 / 底部投票操作栏
   ============================================================ */

import { fanFetchAnswerDetail } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanAvatar,
  fanShowToast,
  fanRenderError,
} from '../components.js';
import { fanStorage, fanFormatNumber, fanFormatTime, fanEscapeHtml, fanCopyText, fanGetQueryParam } from '../utils.js';

/* ---------- 页面骨架：返回 + 邀请回答 / 写回答 ---------- */
const { main, header } = fanInitPage({
  nav: false,
  headerCustom: `
    <div class="fan-ans-top">
      <button type="button" class="fan-zh-icon-btn" data-back aria-label="返回上一页">
        ${fanSvgOf('chevronLeft')}
      </button>
      <div class="fan-ans-top__actions">
        <button type="button" class="fan-ans-top__btn" data-act="invite">
          ${fanSvgOf('users')}<span>邀请回答</span>
        </button>
        <button type="button" class="fan-ans-top__btn" data-act="write">
          ${fanSvgOf('edit')}<span>写回答</span>
        </button>
      </div>
    </div>`,
});
header.classList.add('fan-header--ans');
main.classList.add('fan-main--flush', 'fan-ans-main');

/* ---------- 状态 ---------- */
let fanQuestion = null;
let fanAnswer = null;
let fanBar = null;
let fanVote = fanStorage.get('fan_ans_vote', null);
let fanCollected = !!fanStorage.get('fan_ans_collected', false);
let fanFollowed = false;
let fanCommentCount = 0;

const fanSkeleton = `
  <div class="fan-ans-skeleton">
    <div class="fan-skeleton" style="width:88%;height:28px;margin:18px 16px 0"></div>
    <div class="fan-skeleton" style="width:64%;height:28px;margin:8px 16px 0"></div>
    <div class="fan-skeleton" style="width:46%;height:14px;margin:14px 16px 0"></div>
    <div class="fan-ans-skeleton__author">
      <span class="fan-skeleton fan-skeleton--circle" style="width:48px;height:48px"></span>
      <span class="fan-skeleton" style="width:130px;height:16px"></span>
    </div>
    ${'<div class="fan-skeleton" style="width:90%;height:18px;margin:22px 16px 0"></div>'.repeat(6)}
  </div>`;

/* ---------- 头像 ---------- */
function fanAvatarOf(size, cls) {
  const a = fanAnswer && fanAnswer.author;
  if (!a) return '';
  return a.avatar
    ? `<img class="${cls}" src="${a.avatar}" alt="${fanEscapeHtml(a.name)}" width="${size}" height="${size}" loading="lazy">`
    : fanAvatar(a.name, fanAnswer.avatarSeed || 0, size, cls);
}

/* ---------- 评论 ---------- */
function fanCommentHTML(c) {
  return `
    <div class="fan-ans-comment">
      ${fanAvatar(c.name, 0, 28, 'fan-ans-comment__avatar')}
      <div class="fan-ans-comment__body">
        <p class="fan-ans-comment__head"><b>${fanEscapeHtml(c.name)}</b><span>${fanFormatTime(c.time)}</span></p>
        <p class="fan-ans-comment__text">${fanEscapeHtml(c.text)}</p>
      </div>
    </div>`;
}

/* ---------- 主渲染 ---------- */
function fanRender() {
  const q = fanQuestion;
  const a = fanAnswer;
  fanCommentCount = a.commentCount || (a.comments || []).length;
  const comments = (a.comments || []).slice(0, 3).map(fanCommentHTML).join('');
  const answerCountText = Number(q.answerCount || 0).toLocaleString('en-US');

  main.innerHTML = `
    <article class="fan-ans-question">
      <h1 class="fan-ans-question__title">${fanEscapeHtml(q.title)}</h1>
      <p class="fan-ans-question__meta">
        彧 · ${answerCountText} 个回答 · ${fanFormatNumber(q.followCount || 0)} 个关注
        ${fanSvgOf('chevronRight')}
      </p>
    </article>
    <div class="fan-ans-hr"></div>

    <section class="fan-ans-author">
      ${fanAvatarOf(48, 'fan-ans-author__avatar')}
      <div class="fan-ans-author__main">
        <p class="fan-ans-author__name">
          ${fanEscapeHtml(a.author.name)}
          ${a.author.verified ? `<span class="fan-ans-author__badge" aria-label="认证用户">${fanSvgOf('check')}</span>` : ''}
        </p>
        <p class="fan-ans-author__bio">${fanEscapeHtml(a.author.bio || '')}</p>
      </div>
      <button type="button" class="fan-ans-follow" data-act="follow">+ 关注</button>
      <button type="button" class="fan-ans-share" data-act="share" aria-label="分享这个回答">${fanSvgOf('share')}</button>
    </section>

    <div class="fan-ans-agree-line">
      <span class="fan-ans-agree-line__left">
        ${fanFormatNumber(a.likes)} 人赞同了该回答 ${fanSvgOf('chevronRight')}
      </span>
      <span class="fan-ans-listen">${fanSvgOf('headphones')} ${a.listeners || 0} 人听过</span>
    </div>

    <div class="fan-ans-body">${a.content}</div>

    <section class="fan-ans-comments" id="fanAnsComments" aria-label="评论">
      <h2 class="fan-ans-comments__title"><span data-comment-title>${fanCommentCount}</span> 条评论</h2>
      <div id="fanAnsCommentList">${comments}</div>
      <form class="fan-ans-comment-form" id="fanAnsCommentForm">
        <input class="fan-ans-comment-form__input" id="fanAnsCommentInput" type="text"
          placeholder="写下你的评论..." maxlength="200" autocomplete="off" aria-label="写下你的评论">
        <button type="submit" class="fan-ans-comment-form__send">发送</button>
      </form>
    </section>

    <button type="button" class="fan-ans-down" data-act="scroll-down" aria-label="继续浏览">
      ${fanSvgOf('chevronDown')}
    </button>`;

  const last = main.querySelector('.fan-ans-last__text');
  if (last) {
    last.insertAdjacentHTML('afterend', `<span class="fan-ans-edit-mark" aria-hidden="true">${fanSvgOf('edit')}</span>`);
  }

  fanRenderBar();
  fanBindActions(main);
  fanBindActions(fanBar);
  fanBindCommentForm();
  fanSyncVote();
  fanSyncCollect();
  fanSyncFollow();
}

/* ---------- 底部操作栏 ---------- */
function fanRenderBar() {
  const a = fanAnswer;
  fanBar = document.createElement('div');
  fanBar.className = 'fan-ans-bar';
  fanBar.innerHTML = `
    <div class="fan-ans-bar__author">
      ${fanAvatarOf(28, 'fan-ans-bar__avatar')}
      <span class="fan-ans-bar__name">${fanEscapeHtml(a.author.name)}</span>
      <button type="button" class="fan-ans-bar__follow" data-act="follow">+ 关注</button>
    </div>
    <div class="fan-ans-bar__acts">
      <button type="button" class="fan-ans-bar__act fan-ans-bar__act--vote" data-act="up" aria-label="赞同">
        <span class="fan-ans-bar__count" data-up-count>${fanFormatNumber(a.likes)}</span>
        ${fanSvgOf('upTriangle')}
      </button>
      <button type="button" class="fan-ans-bar__act fan-ans-bar__act--down" data-act="down" aria-label="反对">
        ${fanSvgOf('upTriangle')}
      </button>
      <button type="button" class="fan-ans-bar__act" data-act="collect" aria-label="收藏">
        <span class="fan-ans-bar__count" data-collect-count>${fanFormatNumber(a.collects || 0)}</span>
        ${fanSvgOf('star')}
      </button>
      <button type="button" class="fan-ans-bar__act" data-act="comments" aria-label="评论">
        <span class="fan-ans-bar__count" data-comment-count>${fanFormatNumber(fanCommentCount)}</span>
        ${fanSvgOf('comment')}
      </button>
      <button type="button" class="fan-ans-bar__act" data-act="more" aria-label="更多">
        ${fanSvgOf('more')}
      </button>
    </div>`;
  document.body.appendChild(fanBar);
}

/* ---------- 状态同步 ---------- */
function fanSyncVote() {
  if (!fanBar || !fanAnswer) return;
  const upBtn = fanBar.querySelector('[data-act="up"]');
  const downBtn = fanBar.querySelector('[data-act="down"]');
  const countEl = fanBar.querySelector('[data-up-count]');
  if (countEl) countEl.textContent = fanFormatNumber(fanAnswer.likes + (fanVote === 'up' ? 1 : 0));
  if (upBtn) upBtn.classList.toggle('is-active', fanVote === 'up');
  if (downBtn) downBtn.classList.toggle('is-active', fanVote === 'down');
}

function fanSyncCollect() {
  if (!fanBar || !fanAnswer) return;
  const btn = fanBar.querySelector('[data-act="collect"]');
  const countEl = fanBar.querySelector('[data-collect-count]');
  if (countEl) countEl.textContent = fanFormatNumber((fanAnswer.collects || 0) + (fanCollected ? 1 : 0));
  if (btn) btn.classList.toggle('is-collected', fanCollected);
}

function fanSyncFollow() {
  document.querySelectorAll('.fan-ans-follow, .fan-ans-bar__follow').forEach((btn) => {
    btn.textContent = fanFollowed ? '已关注' : '+ 关注';
    btn.classList.toggle('is-followed', fanFollowed);
  });
}

/* ---------- 交互 ---------- */
function fanBindActions(container) {
  if (!container) return;
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;

    if (act === 'follow') {
      fanFollowed = !fanFollowed;
      fanSyncFollow();
      fanShowToast(fanFollowed ? `已关注${fanAnswer.author.name}` : '已取消关注', { type: fanFollowed ? 'success' : 'info' });
    } else if (act === 'share') {
      fanCopyText(location.href).then(() => fanShowToast('链接已复制，快去分享吧', { type: 'success' }));
    } else if (act === 'up') {
      fanVote = fanVote === 'up' ? null : 'up';
      fanStorage.set('fan_ans_vote', fanVote);
      fanSyncVote();
      fanShowToast(fanVote === 'up' ? '感谢你的赞同' : '已取消赞同', { type: fanVote === 'up' ? 'success' : 'info' });
    } else if (act === 'down') {
      fanVote = fanVote === 'down' ? null : 'down';
      fanStorage.set('fan_ans_vote', fanVote);
      fanSyncVote();
      fanShowToast(fanVote === 'down' ? '已标记为反对' : '已取消反对', { type: 'info' });
    } else if (act === 'collect') {
      fanCollected = !fanCollected;
      fanStorage.set('fan_ans_collected', fanCollected);
      fanSyncCollect();
      fanShowToast(fanCollected ? '已收藏这个回答' : '已取消收藏', { type: fanCollected ? 'success' : 'info' });
    } else if (act === 'comments') {
      const section = document.getElementById('fanAnsComments');
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => document.getElementById('fanAnsCommentInput')?.focus(), 350);
    } else if (act === 'more') {
      fanShowToast('更多操作即将上线', { type: 'info' });
    } else if (act === 'scroll-down') {
      window.scrollBy({ top: window.innerHeight * 0.72, behavior: 'smooth' });
    } else if (act === 'invite') {
      fanCopyText(location.href).then(() => fanShowToast('邀请链接已复制', { type: 'success' }));
    } else if (act === 'write') {
      location.href = 'publish.html';
    }
  });
}

/* ---------- 评论表单 ---------- */
function fanBindCommentForm() {
  const form = document.getElementById('fanAnsCommentForm');
  const input = document.getElementById('fanAnsCommentInput');
  if (!form || !input) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) {
      fanShowToast('评论内容不能为空', { type: 'error' });
      input.focus();
      return;
    }
    const me = fanStorage.get('fan_user', { name: '水亦未止' });
    const item = { name: (me && me.name) || '水亦未止', text, time: new Date().toISOString() };
    const list = document.getElementById('fanAnsCommentList');
    list.insertAdjacentHTML('afterbegin', fanCommentHTML(item));
    input.value = '';
    fanCommentCount += 1;
    const titleEl = main.querySelector('[data-comment-title]');
    const barCount = fanBar && fanBar.querySelector('[data-comment-count]');
    if (titleEl) titleEl.textContent = fanCommentCount;
    if (barCount) barCount.textContent = fanFormatNumber(fanCommentCount);
    fanShowToast('评论成功', { type: 'success' });
  });
}

/* ---------- 加载 ---------- */
async function fanLoad() {
  main.innerHTML = fanSkeleton;
  if (fanBar) {
    fanBar.remove();
    fanBar = null;
  }
  try {
    const id = fanGetQueryParam('id') || 'q1';
    const item = await fanFetchAnswerDetail(id);
    fanQuestion = item.question;
    fanAnswer = item.answer;
    fanRender();
  } catch (err) {
    main.innerHTML = '';
    main.appendChild(fanRenderError(err.message, fanLoad));
  }
}

header.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="invite"]')) {
    fanCopyText(location.href).then(() => fanShowToast('邀请链接已复制', { type: 'success' }));
  } else if (e.target.closest('[data-act="write"]')) {
    location.href = 'publish.html';
  }
});

fanLoad();
