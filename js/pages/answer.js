/* ============================================================
   彧（yù）· 回答详情页
   相关问题 / 精选回答全文与评论 / 我的回答（本地持久化）
   底部写回答面板：字数统计 / 校验 / 发布入场动画
   ============================================================ */

import { fetchQuestionDetail } from '../api.js';
import {
  initPage,
  svgOf,
  fanAvatar,
  bindLike,
  bindShare,
  bindComments,
  renderComments,
  renderError,
  mountBackTop,
  showToast,
} from '../components.js';
import { storage, formatNumber, formatTime, escapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main } = initPage({ back: true, nav: false, title: '回答详情' });

main.innerHTML = `
  <div class="fan-answer-detail" id="answerDetail" aria-label="回答内容"></div>
  <section class="fan-myanswers" id="myAnswers" aria-label="我的回答"></section>`;

/* ---------- 底部操作栏（复用 .fan-qbar 样式） ---------- */
const bookmarked = storage.get('fan_bookmarks', []).includes('a1');
const qbar = document.createElement('div');
qbar.className = 'fan-qbar';
qbar.innerHTML = `
  <div class="fan-qbar__inner">
    <button type="button" class="fan-qbar__write" data-act="write-open" aria-label="打开写回答面板">
      ${svgOf('edit')}<span>写下你的回答…</span>
    </button>
    <button type="button" class="fan-qbar__act" data-act="like" data-id="a1" data-liked="0" data-count="12435" aria-pressed="false" aria-label="赞同这个回答">
      <span data-like-icon>${svgOf('heart')}</span><span data-like-count>${formatNumber(12435)}</span>
    </button>
    <button type="button" class="fan-qbar__act${bookmarked ? ' is-active' : ''}" data-act="bookmark" aria-label="收藏回答">
      ${svgOf('bookmark')}<span>${bookmarked ? '已收藏' : '收藏'}</span>
    </button>
    <button type="button" class="fan-qbar__act" data-act="share" aria-label="分享回答">
      ${svgOf('share')}<span>分享</span>
    </button>
  </div>`;
document.body.appendChild(qbar);

/* ---------- 写回答面板 ---------- */
const writePanel = document.createElement('div');
writePanel.className = 'fan-write-panel';
writePanel.setAttribute('role', 'dialog');
writePanel.setAttribute('aria-label', '写下你的回答');
writePanel.innerHTML = `
  <div class="fan-write-panel__inner">
    <div class="fan-write-panel__head">
      <span class="fan-write-panel__title">写下你的回答</span>
      <div class="fan-write-panel__tools">
        <span class="fan-write-panel__counter"><b data-write-count>0</b>/1000</span>
        <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="write-cancel">取消</button>
        <button type="button" class="fan-btn fan-btn--sm" data-act="write-submit">发布</button>
      </div>
    </div>
    <textarea class="fan-write-panel__textarea" data-write-input rows="6" maxlength="1000"
      placeholder="认真分享你的经验与见解，友善发言…" aria-label="回答内容"></textarea>
    <p class="fan-write-panel__tip">发布即代表同意《彧社区规范》，请友善发言</p>
  </div>`;
document.body.appendChild(writePanel);

/* ---------- 面板开关与字数统计 ---------- */
const writeInput = writePanel.querySelector('[data-write-input]');
const writeCount = writePanel.querySelector('[data-write-count]');

function showPanel() {
  writePanel.classList.add('is-show');
  writeInput.focus();
}
function hidePanel() {
  writePanel.classList.remove('is-show');
}
writeInput.addEventListener('input', () => {
  const len = writeInput.value.length;
  writeCount.textContent = len;
  writeCount.parentElement.classList.toggle('is-warn', len > 900);
});

qbar.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="write-open"]')) {
    showPanel();
    return;
  }
  const bm = e.target.closest('[data-act="bookmark"]');
  if (bm) {
    const list = storage.get('fan_bookmarks', []);
    const has = list.includes('a1');
    storage.set('fan_bookmarks', has ? list.filter((x) => x !== 'a1') : [...list, 'a1']);
    bm.classList.toggle('is-active', !has);
    bm.querySelector('span').textContent = has ? '收藏' : '已收藏';
    showToast(has ? '已取消收藏' : '已收藏，可在个人中心查看', { type: has ? 'info' : 'success' });
  }
});

writePanel.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="write-cancel"]')) hidePanel();
  if (e.target.closest('[data-act="write-submit"]')) submitAnswer();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && writePanel.classList.contains('is-show')) hidePanel();
});

/* ---------- 发布回答 ---------- */
function submitAnswer() {
  const text = writeInput.value.trim();
  if (text.length < 5) {
    showToast('回答至少 5 个字，认真一点嘛', { type: 'error' });
    return;
  }
  const me = storage.get('fan_user', { name: '樊博' });
  const item = {
    id: `a-${Date.now()}`,
    author: me.name || '樊博',
    seed: 5,
    text,
    time: new Date().toISOString(),
  };
  const posts = storage.get('fan_my_posts', []);
  storage.set('fan_my_posts', [item, ...posts]);
  writeInput.value = '';
  writeCount.textContent = '0';
  hidePanel();
  renderMyAnswers([item, ...posts]);
  showToast('发布成功，感谢分享', { type: 'success' });
}

/* ---------- 数据加载 ---------- */
const SKELETON = `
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

async function loadAnswer() {
  const detailEl = document.getElementById('answerDetail');
  detailEl.innerHTML = SKELETON;
  try {
    const data = await fetchQuestionDetail();
    renderRelated(data.question);
    renderFeatured(data.answers[0]);
  } catch (err) {
    detailEl.innerHTML = '';
    detailEl.appendChild(renderError(err.message, loadAnswer));
  }
  renderMyAnswers(storage.get('fan_my_posts', []));
  afterRender();
}

/* ---------- 相关问题卡片 ---------- */
function renderRelated(q) {
  const detailEl = document.getElementById('answerDetail');
  const related = document.createElement('article');
  related.className = 'fan-card fan-card--hover fan-relate';
  related.dataset.goto = `question.html?id=${q.id}`;
  related.setAttribute('role', 'link');
  related.tabIndex = 0;
  related.innerHTML = `
    <span class="fan-relate__bar" aria-hidden="true"></span>
    <div class="fan-relate__body">
      <span class="fan-relate__label">${svgOf('comment')}相关问题</span>
      <h2 class="fan-relate__title">${escapeHtml(q.title)}</h2>
      <p class="fan-relate__meta">${formatNumber(q.followCount)} 关注 · ${formatNumber(q.answerCount)} 个回答</p>
    </div>
    ${svgOf('chevronRight', 'fan-relate__arrow')}`;
  detailEl.appendChild(related);
}

/* ---------- 精选回答（全文 + 展开的评论区） ---------- */
function renderFeatured(a) {
  if (!a) return;
  const detailEl = document.getElementById('answerDetail');
  const liked = storage.get('fan_liked', []).includes(a.id);
  const card = document.createElement('article');
  card.className = 'fan-card fan-answer';
  card.dataset.id = a.id;
  card.innerHTML = `
    <div class="fan-answer__head">
      ${fanAvatar(a.author.name, a.avatarSeed, 40)}
      <div class="fan-answer__who">
        <p class="fan-answer__name">${escapeHtml(a.author.name)}</p>
        <p class="fan-answer__bio">${escapeHtml(a.author.bio || '')}</p>
      </div>
      <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="follow-author" data-followed="0" aria-pressed="false">关注</button>
    </div>
    <div class="fan-rich">${a.content}</div>
    <p class="fan-answer__time">发布于 ${formatTime(a.time)}</p>
    <div class="fan-acts fan-answer__acts">
      <button type="button" class="fan-act${liked ? ' is-liked' : ''}" data-act="like" data-liked="${liked ? 1 : 0}" data-count="${a.likes}" aria-pressed="${liked}" aria-label="赞同这个回答">
        <span class="fan-act__icon" data-like-icon>${svgOf(liked ? 'heartFill' : 'heart')}</span>
        <span class="fan-act__count" data-like-count>${formatNumber(a.likes)}</span>
      </button>
      <button type="button" class="fan-act" data-act="jump-comments" aria-label="查看评论">
        ${svgOf('comment', 'fan-act__icon')}<span>${a.comments.length} 条评论</span>
      </button>
      <button type="button" class="fan-act" data-act="share" aria-label="分享这个回答">${svgOf('share', 'fan-act__icon')}</button>
    </div>
    <div class="fan-answer__comments" aria-label="评论区">
      ${renderComments(a.comments)}
      <div class="fan-comment-form">
        <input type="text" class="fan-comment-form__input" data-comment-input placeholder="友善评论，理性发言" aria-label="写下你的评论" maxlength="200" autocomplete="off">
        <button type="button" class="fan-comment-form__send" data-comment-send aria-label="发送评论">${svgOf('send')}</button>
      </div>
    </div>`;
  detailEl.appendChild(card);
}

/* ---------- 我的回答列表 ---------- */
function renderMyAnswers(posts) {
  const section = document.getElementById('myAnswers');
  if (!posts.length) {
    section.innerHTML = '';
    section.hidden = true;
    return;
  }
  section.hidden = false;
  section.innerHTML = `
    <h2 class="fan-myanswers__title">我的回答<span>${posts.length} 条 · 本地持久化</span></h2>
    ${posts.map(myAnswerCard).join('')}`;
}

function myAnswerCard(item) {
  const liked = storage.get('fan_liked', []).includes(item.id);
  return `
  <article class="fan-card fan-answer fan-answer--mine" style="animation-delay:0ms" data-id="${item.id}">
    <div class="fan-answer__head">
      ${fanAvatar(item.author, item.seed, 40)}
      <div class="fan-answer__who">
        <p class="fan-answer__name">${escapeHtml(item.author)}</p>
        <p class="fan-answer__bio">${formatTime(item.time)}</p>
      </div>
    </div>
    <div class="fan-rich"><p>${escapeHtml(item.text).replace(/\n/g, '<br>')}</p></div>
    <div class="fan-acts fan-answer__acts">
      <button type="button" class="fan-act${liked ? ' is-liked' : ''}" data-act="like" data-liked="${liked ? 1 : 0}" data-count="1" aria-pressed="${liked}" aria-label="赞同这个回答">
        <span class="fan-act__icon" data-like-icon>${svgOf(liked ? 'heartFill' : 'heart')}</span>
        <span class="fan-act__count" data-like-count>${liked ? 2 : 1}</span>
      </button>
      <button type="button" class="fan-act" data-act="share" aria-label="分享这个回答">${svgOf('share', 'fan-act__icon')}</button>
    </div>
  </article>`;
}

/* ---------- 页面级交互 ---------- */
main.addEventListener('click', (e) => {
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
  /* 滚动到评论区 */
  const jumpBtn = e.target.closest('[data-act="jump-comments"]');
  if (jumpBtn) {
    jumpBtn.closest('.fan-answer').querySelector('.fan-answer__comments')
      .scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
});

/* ---------- 渲染后绑定公共组件 ---------- */
function afterRender() {
  bindLike(main, persistLike);
  bindLike(qbar, persistLike);
  bindShare(main);
  bindShare(qbar);
  bindComments(main);
  mountBackTop({ noNav: true });
}

function persistLike(liked, btn) {
  const id = btn.closest('[data-id]')?.dataset.id || 'a1';
  const likedList = storage.get('fan_liked', []);
  storage.set('fan_liked', liked ? [...likedList, id] : likedList.filter((x) => x !== id));
  showToast(liked ? '感谢你的赞同' : '已取消赞同', { type: liked ? 'success' : 'info' });
}

/* ---------- 启动 ---------- */
loadAnswer();
