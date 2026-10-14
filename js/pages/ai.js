/* ============================================================
   彧（yù）· AI 直答页（24002120314 樊博）
   猜你想问 / 对话气泡 / 正在检索动画 / 参考来源 /
   回答操作（复制 · 赞同 · 重新生成 · 追问）/ 对话记录 localStorage 持久化
   ============================================================ */

import { fetchAI } from '../api.js';
import {
  initPage,
  svgOf,
  showToast,
  showModal,
  renderError,
} from '../components.js';
import { storage, escapeHtml, copyText } from '../utils.js';

/* ---------- 页面骨架：默认头部 + 右侧「清空对话」 ---------- */
const { main, header } = initPage({
  navActive: 'ai',
  title: '直答',
  headerRight: `<button type="button" class="fan-icon-btn" data-act="clear" aria-label="清空对话记录">${svgOf('trash')}</button>`,
});

main.innerHTML = `
  <section class="fan-ai-welcome is-hidden" aria-label="直答欢迎区"></section>
  <section class="fan-ai-list" aria-label="对话记录"></section>`;

/* ---------- 底部提问栏（悬浮于底部导航之上） ---------- */
const bar = document.createElement('div');
bar.className = 'fan-ai-bar';
bar.innerHTML = `
  <div class="fan-ai-bar__inner">
    <input type="text" class="fan-ai-bar__input" placeholder="向直答提问…" aria-label="向直答提问" maxlength="120" autocomplete="off">
    <button type="button" class="fan-ai-bar__send" aria-label="发送问题" disabled>${svgOf('send', 'fan-icon')}</button>
  </div>`;
document.body.appendChild(bar);

const welcomeEl = main.querySelector('.fan-ai-welcome');
const listEl = main.querySelector('.fan-ai-list');
const inputEl = bar.querySelector('.fan-ai-bar__input');
const sendBtn = bar.querySelector('.fan-ai-bar__send');

/* ---------- 状态 ---------- */
let AI = null;                                  /* 接口数据（欢迎语 / 猜你想问 / 问答库） */
let history = storage.get('fan_ai_chat', []);   /* 对话记录（localStorage 持久化） */
let waiting = false;                            /* 是否正在生成回答 */
let typingEl = null;                            /* 正在检索的占位节点 */

/* ============================================================
   一、渲染
   ============================================================ */

/* ---------- 欢迎区：渐变光球 + 猜你想问 ---------- */
function renderWelcome() {
  welcomeEl.innerHTML = `
    <div class="fan-ai-orb">${svgOf('sparkle', 'fan-icon')}</div>
    <h2 class="fan-ai-welcome__title">${escapeHtml(AI.greeting.title)}</h2>
    <p class="fan-ai-welcome__sub">${escapeHtml(AI.greeting.sub)}</p>
    <div class="fan-ai-suggests">
      ${AI.suggests.map((s, i) => `
        <button type="button" class="fan-ai-suggest" style="animation-delay:${i * 45}ms" data-act="suggest" data-index="${i}">
          <span class="fan-ai-suggest__icon">${svgOf('sparkle', 'fan-icon')}</span>
          <span class="fan-ai-suggest__tag">${escapeHtml(s.tag)}</span>
          <span class="fan-ai-suggest__text">${escapeHtml(s.text)}</span>
          ${svgOf('chevronRight', 'fan-icon')}
        </button>`).join('')}
    </div>
    <p class="fan-ai-welcome__note">${escapeHtml(AI.greeting.note)}</p>`;
}

/* ---------- 参考来源（点击跳转问题详情） ---------- */
function refsHTML(refs = []) {
  if (!refs.length) return '';
  return `
    <div class="fan-ai-refs">
      <p class="fan-ai-refs__title">${svgOf('search', 'fan-icon')}参考了 ${refs.length} 条社区回答</p>
      ${refs.map((r, i) => `
        <div class="fan-ai-ref" data-goto="question.html" role="link" tabindex="0">
          <span class="fan-ai-ref__num">${i + 1}</span>
          <div class="fan-ai-ref__body">
            <p class="fan-ai-ref__title">${escapeHtml(r.title)}</p>
            <p class="fan-ai-ref__meta">${escapeHtml(r.meta)}</p>
          </div>
        </div>`).join('')}
    </div>`;
}

/* ---------- 单条消息 ---------- */
function msgHTML(msg, index) {
  if (msg.role === 'user') {
    return `<div class="fan-ai-msg fan-ai-msg--user">
      <div class="fan-ai-bubble">${escapeHtml(msg.text)}</div>
    </div>`;
  }
  return `
    <div class="fan-ai-msg fan-ai-msg--ai" data-index="${index}">
      <span class="fan-ai-avatar">${svgOf('sparkle', 'fan-icon')}</span>
      <div class="fan-ai-body">
        <div class="fan-ai-name">直答<span class="fan-ai-badge">AI</span></div>
        <div class="fan-ai-bubble">
          ${msg.paras.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          ${refsHTML(msg.refs)}
        </div>
        <div class="fan-ai-acts">
          <button type="button" class="fan-ai-act" data-act="copy">${svgOf('edit', 'fan-icon')}复制</button>
          <button type="button" class="fan-ai-act${msg.liked ? ' is-liked' : ''}" data-act="agree" aria-pressed="${msg.liked}">${svgOf(msg.liked ? 'heartFill' : 'heart', 'fan-icon')}<span data-agree-count>${msg.likes}</span></button>
          <button type="button" class="fan-ai-act" data-act="regen">${svgOf('refresh', 'fan-icon')}重新生成</button>
          <button type="button" class="fan-ai-act" data-act="followup">${svgOf('comment', 'fan-icon')}追问</button>
        </div>
        <p class="fan-ai-disclaimer">内容由 AI 生成，仅供参考</p>
      </div>
    </div>`;
}

/** 全量渲染（首次进入 / 清空 / 重新生成后） */
function renderList() {
  listEl.innerHTML = history.map((m, i) => msgHTML(m, i)).join('');
  welcomeEl.classList.toggle('is-hidden', history.length > 0);
}

/** 追加单条（避免整列表重播入场动画） */
function appendMsg(msg, index) {
  listEl.insertAdjacentHTML('beforeend', msgHTML(msg, index));
  welcomeEl.classList.add('is-hidden');
}

/* ---------- 正在检索动画 ---------- */
function showTyping() {
  hideTyping();
  typingEl = document.createElement('div');
  typingEl.className = 'fan-ai-msg fan-ai-msg--ai';
  typingEl.innerHTML = `
    <span class="fan-ai-avatar">${svgOf('sparkle', 'fan-icon')}</span>
    <div class="fan-ai-body">
      <div class="fan-ai-name">直答<span class="fan-ai-badge">AI</span></div>
      <div class="fan-ai-bubble">
        <p class="fan-ai-typing__text">正在检索社区回答…</p>
        <div class="fan-ai-dots"><span></span><span></span><span></span></div>
      </div>
    </div>`;
  listEl.appendChild(typingEl);
  scrollToEnd();
}

function hideTyping() {
  if (typingEl) {
    typingEl.remove();
    typingEl = null;
  }
}

function scrollToEnd(smooth = true) {
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
}

/* ============================================================
   二、问答匹配（本地规则：关键词命中数最高者胜出）
   ============================================================ */
function matchAnswer(question) {
  const q = question.toLowerCase();
  let best = null;
  let bestScore = 0;
  AI.qa.forEach((item) => {
    const score = item.keywords.reduce(
      (n, k) => n + (q.includes(String(k).toLowerCase()) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  });
  const hit = best || AI.fallback;
  return { paras: hit.answer, refs: hit.refs || [] };
}

function save() {
  if (history.length > 40) history = history.slice(-40);   /* 只保留最近 40 条 */
  storage.set('fan_ai_chat', history);
}

/* ============================================================
   三、发送 / 重新生成
   ============================================================ */
function send(text) {
  const question = String(text || '').trim();
  if (!question || waiting) return;
  if (!AI) {
    showToast('直答数据未就绪，请刷新页面重试', { type: 'error' });
    return;
  }
  history.push({ role: 'user', text: question });
  appendMsg(history[history.length - 1], history.length - 1);
  inputEl.value = '';
  syncSend();
  scrollToEnd();

  const { paras, refs } = matchAnswer(question);
  waiting = true;
  showTyping();
  setTimeout(() => {
    hideTyping();
    history.push({ role: 'ai', paras, refs, likes: 12 + Math.floor(Math.random() * 36), liked: false });
    save();
    appendMsg(history[history.length - 1], history.length - 1);
    scrollToEnd();
    waiting = false;
    syncSend();
  }, 900 + Math.random() * 600);
}

function regenerate(index) {
  if (waiting) return;
  let question = '';
  for (let i = index - 1; i >= 0; i--) {
    if (history[i].role === 'user') {
      question = history[i].text;
      break;
    }
  }
  if (!question) return;
  history.splice(index, 1);
  renderList();
  const { paras, refs } = matchAnswer(question);
  waiting = true;
  showTyping();
  setTimeout(() => {
    hideTyping();
    history.push({ role: 'ai', paras, refs, likes: 12 + Math.floor(Math.random() * 36), liked: false });
    save();
    renderList();
    scrollToEnd();
    waiting = false;
    syncSend();
    showToast('已重新生成回答', { type: 'success' });
  }, 800 + Math.random() * 500);
}

/* ============================================================
   四、事件绑定
   ============================================================ */

/* 猜你想问 / 回答操作栏 */
main.addEventListener('click', (e) => {
  const suggestBtn = e.target.closest('[data-act="suggest"]');
  if (suggestBtn) {
    const item = AI && AI.suggests[Number(suggestBtn.dataset.index)];
    if (item) send(item.text);
    return;
  }
  const actBtn = e.target.closest('.fan-ai-act');
  if (!actBtn) return;
  const msgEl = actBtn.closest('.fan-ai-msg');
  const msg = history[Number(msgEl.dataset.index)];
  if (!msg) return;
  const act = actBtn.dataset.act;

  if (act === 'copy') {
    copyText(msg.paras.join('\n')).then(() => showToast('回答已复制到剪贴板', { type: 'success' }));
  } else if (act === 'agree') {
    msg.liked = !msg.liked;
    msg.likes += msg.liked ? 1 : -1;
    actBtn.classList.toggle('is-liked', msg.liked);
    actBtn.setAttribute('aria-pressed', String(msg.liked));
    actBtn.innerHTML = `${svgOf(msg.liked ? 'heartFill' : 'heart', 'fan-icon')}<span data-agree-count>${msg.likes}</span>`;
    save();
    showToast(msg.liked ? '感谢你的赞同' : '已取消赞同', { type: msg.liked ? 'success' : 'info' });
  } else if (act === 'regen') {
    regenerate(Number(msgEl.dataset.index));
  } else if (act === 'followup') {
    inputEl.focus();
    showToast('继续输入你的追问，直答会记得上文', { type: 'info' });
  }
});

/* 底部提问栏 */
function syncSend() {
  sendBtn.disabled = !inputEl.value.trim() || waiting;
}
inputEl.addEventListener('input', syncSend);
inputEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  send(inputEl.value);
});
sendBtn.addEventListener('click', () => {
  send(inputEl.value);
  inputEl.focus();
});

/* 头部「清空对话」 */
header.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-act="clear"]')) return;
  if (!history.length) {
    showToast('当前还没有对话记录', { type: 'info' });
    return;
  }
  const ok = await showModal({
    title: '清空对话记录',
    content: '<p>清空后，保存在本机的全部直答对话将被删除，且无法恢复。</p>',
    confirmText: '清空',
    danger: true,
  });
  if (!ok) return;
  history = [];
  storage.set('fan_ai_chat', []);
  renderList();
  showToast('已清空对话记录', { type: 'success' });
});

/* ============================================================
   五、启动
   ============================================================ */
async function init() {
  renderList();                       /* 先还原上次的对话（若有） */
  try {
    AI = await fetchAI();
  } catch (err) {
    listEl.appendChild(renderError('直答数据加载失败', init));
    return;
  }
  renderWelcome();
  welcomeEl.classList.toggle('is-hidden', history.length > 0);
  if (history.length) scrollToEnd(false);
}
init();
