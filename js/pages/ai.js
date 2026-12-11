/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 看山（知乎 AI 助手暗色还原）
   狐狸欢迎态 / 猜你想问 / 对话气泡 / 参考来源 /
   正在思考动画 / 新对话 / 对话持久化
   ============================================================ */

import { fanFetchAI, fanFetchAIChat } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanMountDrawer,
  fanShowToast,
  fanShowModal,
  fanRenderError,
} from '../components.js';
import { fanStorage, fanEscapeHtml, fanCopyText, fanSleep } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main, header } = fanInitPage({
  navActive: 'ai',
  headerCustom: `
    <div class="fan-zh-bar fan-ai-bar">
      <button type="button" class="fan-zh-icon-btn" data-act="menu" aria-label="打开菜单">
        ${fanSvgOf('menu')}
      </button>
      <button type="button" class="fan-ai-bar__title" data-act="about">
        看山${fanSvgOf('chevronRight')}
      </button>
      <div class="fan-zh-bar__actions">
        <button type="button" class="fan-zh-icon-btn" data-act="history" aria-label="历史对话">
          ${fanSvgOf('bookOpen')}
        </button>
        <button type="button" class="fan-zh-icon-btn" data-act="new" aria-label="开始新对话">
          ${fanSvgOf('smilePlus')}
        </button>
      </div>
    </div>`,
});
main.classList.add('fan-main--flush', 'fan-ai-main');
header.classList.add('fan-header--plain');

const toggleDrawer = fanMountDrawer();

/* ---------- 页面结构 ---------- */
main.innerHTML = `
  <section class="fan-ai-welcome" id="aiWelcome" aria-label="看山欢迎区">
    <img class="fan-ai-mascot" src="images/illustrations/fox.svg" alt="看山北极狐">
    <div class="fan-ai-greeting" id="aiGreeting"></div>
    <div class="fan-ai-suggests" id="aiSuggests"></div>
  </section>
  <section class="fan-ai-chat" id="aiChat" aria-live="polite"></section>
  <div class="fan-ai-bottom">
    <div class="fan-ai-quick" aria-label="快捷指令">
      <button type="button" class="fan-ai-quick__chip" data-prompt="推荐一些今天值得看的内容">${fanSvgOf('sailboat')}逛一逛</button>
      <button type="button" class="fan-ai-quick__chip" data-prompt="陪我聊聊天吧">${fanSvgOf('comment')}聊一聊</button>
      <button type="button" class="fan-ai-quick__chip" data-prompt="给我讲一个短故事">${fanSvgOf('book')}来篇故事</button>
      <button type="button" class="fan-ai-quick__chip" data-prompt="给我一些创作灵感">${fanSvgOf('bulb')}创作灵感</button>
      <button type="button" class="fan-ai-quick__chip" data-prompt="今日热榜有哪些">${fanSvgOf('fire')}看热榜</button>
    </div>
    <form class="fan-ai-inputbar" id="aiForm">
      <input class="fan-ai-inputbar__input" id="aiInput" type="text"
        placeholder="发消息或按住说话..." autocomplete="off" aria-label="给看山发消息" maxlength="120">
      <button type="button" class="fan-ai-inputbar__mic" data-act="voice" aria-label="语音输入">
        ${fanSvgOf('mic', 'fan-icon')}
      </button>
    </form>
  </div>`;

/* ---------- 状态 ---------- */
const welcomeEl = document.getElementById('aiWelcome');
const greetingEl = document.getElementById('aiGreeting');
const suggestsEl = document.getElementById('aiSuggests');
const chatEl = document.getElementById('aiChat');
const formEl = document.getElementById('aiForm');
const inputEl = document.getElementById('aiInput');

let AI = null;
let history = fanStorage.get('fan_ai_chat', []);
let waiting = false;
let typingEl = null;

/* ---------- 欢迎区 ---------- */
function renderWelcome() {
  greetingEl.textContent = AI.greeting.title;
  suggestsEl.innerHTML = AI.suggests.map((s) => `
    <button type="button" class="fan-ai-suggest" data-act="suggest" data-text="${fanEscapeHtml(s.text)}">
      <span>${fanEscapeHtml(s.text)}</span>${fanSvgOf('arrowUpRight')}
    </button>`).join('');
}

/* ---------- LLM 返回的轻量 Markdown 只保留安全格式 ---------- */
function formatText(text) {
  let out = fanEscapeHtml(text);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/^#{1,4}\s+/, '');
  out = out.replace(/^[-*]\s+/, '• ');
  return out;
}

/* ---------- 参考来源 ---------- */
function refsHTML(refs = []) {
  if (!refs.length) return '';
  return `
    <div class="fan-ai-refs">
      <p class="fan-ai-refs__title">${fanSvgOf('search')}参考了 ${refs.length} 条社区回答</p>
      ${refs.map((r, i) => `
        <div class="fan-ai-ref" data-goto="question.html" role="link" tabindex="0">
          <span class="fan-ai-ref__num">${i + 1}</span>
          <div class="fan-ai-ref__body">
            <p class="fan-ai-ref__title">${fanEscapeHtml(r.title)}</p>
            <p class="fan-ai-ref__meta">${fanEscapeHtml(r.meta)}</p>
          </div>
        </div>`).join('')}
    </div>`;
}

/* ---------- 消息渲染 ---------- */
function msgHTML(msg, index) {
  if (msg.role === 'user') {
    return `<div class="fan-ai-msg fan-ai-msg--user">
      <div class="fan-ai-msg__bubble">${fanEscapeHtml(msg.text)}</div>
    </div>`;
  }
  return `
    <div class="fan-ai-msg fan-ai-msg--ai" data-index="${index}">
      <p class="fan-ai-msg__name">看山</p>
      <div class="fan-ai-msg__bubble">
        ${msg.paras.map((p) => `<p>${formatText(p)}</p>`).join('')}
        ${refsHTML(msg.refs)}
      </div>
      <div class="fan-ai-msg__acts">
        <button type="button" class="fan-ai-act" data-act="copy">${fanSvgOf('edit')}复制</button>
        <button type="button" class="fan-ai-act${msg.liked ? ' is-liked' : ''}" data-act="agree" aria-pressed="${msg.liked}">${fanSvgOf(msg.liked ? 'heartFill' : 'heart')}<span data-agree-count>${msg.likes}</span></button>
        <button type="button" class="fan-ai-act" data-act="regen">${fanSvgOf('refresh')}重新生成</button>
      </div>
      <p class="fan-ai-disclaimer">内容由 AI 生成，仅供参考</p>
    </div>`;
}

function renderChat() {
  chatEl.innerHTML = history.map((m, i) => msgHTML(m, i)).join('');
  welcomeEl.classList.toggle('is-hidden', history.length > 0);
}

function appendMsg(msg, index) {
  chatEl.insertAdjacentHTML('beforeend', msgHTML(msg, index));
  welcomeEl.classList.add('is-hidden');
}

function showTyping() {
  hideTyping();
  typingEl = document.createElement('div');
  typingEl.className = 'fan-ai-msg fan-ai-msg--ai fan-ai-typing';
  typingEl.innerHTML = `
    <p class="fan-ai-msg__name">看山</p>
    <div class="fan-ai-msg__bubble">
      <span class="fan-ai-typing__text">正在检索社区回答</span>
      <span class="fan-ai-dots"><i></i><i></i><i></i></span>
    </div>`;
  chatEl.appendChild(typingEl);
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

/* ---------- 本地问答匹配 ---------- */
function matchAnswer(question) {
  const q = question.toLowerCase();
  let best = null;
  let bestScore = 0;
  AI.qa.forEach((item) => {
    const score = item.keywords.reduce((n, k) => n + (q.includes(String(k).toLowerCase()) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  });
  const hit = best || AI.fallback;
  return { paras: hit.answer, refs: hit.refs || [] };
}

function save() {
  if (history.length > 40) history = history.slice(-40);
  fanStorage.set('fan_ai_chat', history);
}

/* ---------- 优先真实 LLM，失败回退本地规则 ---------- */
let fallbackNotified = false;

async function requestAnswer(question) {
  const started = Date.now();
  try {
    const result = await fanFetchAIChat(question);
    const paras = String(result.answer || '')
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!paras.length) throw new Error('LLM 返回为空');
    return { paras, refs: [], source: 'llm' };
  } catch (err) {
    const local = matchAnswer(question);
    const remain = Math.max(0, 550 - (Date.now() - started));
    if (remain) await fanSleep(remain);
    if (!fallbackNotified) {
      fallbackNotified = true;
      fanShowToast('LLM 暂不可用，本次使用本地检索回答', { type: 'info' });
    }
    return { ...local, source: 'local' };
  }
}

/* ---------- 发送 / 重新生成 ---------- */
async function send(text) {
  const question = String(text || '').trim();
  if (!question || waiting) return;
  if (!AI) {
    fanShowToast('看山数据未就绪，请刷新页面重试', { type: 'error' });
    return;
  }
  history.push({ role: 'user', text: question });
  appendMsg(history[history.length - 1], history.length - 1);
  inputEl.value = '';
  scrollToEnd();

  waiting = true;
  showTyping();
  const { paras, refs } = await requestAnswer(question);
  hideTyping();
  history.push({ role: 'ai', paras, refs, likes: 12 + Math.floor(Math.random() * 36), liked: false });
  save();
  appendMsg(history[history.length - 1], history.length - 1);
  scrollToEnd();
  waiting = false;
}

async function regenerate(index) {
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
  renderChat();
  waiting = true;
  showTyping();
  const { paras, refs } = await requestAnswer(question);
  hideTyping();
  history.push({ role: 'ai', paras, refs, likes: 12 + Math.floor(Math.random() * 36), liked: false });
  save();
  renderChat();
  scrollToEnd();
  waiting = false;
  fanShowToast('已重新生成回答', { type: 'success' });
}

/* ---------- 事件：欢迎区 & 对话操作 ---------- */
main.addEventListener('click', (e) => {
  const suggest = e.target.closest('[data-act="suggest"]');
  if (suggest) {
    send(suggest.dataset.text);
    return;
  }
  const quick = e.target.closest('[data-prompt]');
  if (quick) {
    send(quick.dataset.prompt);
    return;
  }
  const actBtn = e.target.closest('.fan-ai-act');
  if (!actBtn) return;
  const msgEl = actBtn.closest('.fan-ai-msg');
  const msg = history[Number(msgEl.dataset.index)];
  if (!msg) return;
  const act = actBtn.dataset.act;
  if (act === 'copy') {
    fanCopyText(msg.paras.join('\n')).then(() => fanShowToast('回答已复制到剪贴板', { type: 'success' }));
  } else if (act === 'agree') {
    msg.liked = !msg.liked;
    msg.likes += msg.liked ? 1 : -1;
    actBtn.classList.toggle('is-liked', msg.liked);
    actBtn.setAttribute('aria-pressed', String(msg.liked));
    actBtn.innerHTML = `${fanSvgOf(msg.liked ? 'heartFill' : 'heart')}<span data-agree-count>${msg.likes}</span>`;
    save();
  } else if (act === 'regen') {
    regenerate(Number(msgEl.dataset.index));
  }
});

/* ---------- 输入 ---------- */
formEl.addEventListener('submit', (e) => {
  e.preventDefault();
  send(inputEl.value);
  inputEl.focus();
});
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    send(inputEl.value);
  }
});
document.querySelector('.fan-ai-inputbar__mic').addEventListener('click', () => {
  fanShowToast('语音输入即将上线，先打字和我聊聊吧', { type: 'info' });
});

/* ---------- 顶栏 ---------- */
header.addEventListener('click', async (e) => {
  if (e.target.closest('[data-act="menu"]')) {
    toggleDrawer(true);
    return;
  }
  if (e.target.closest('[data-act="about"]')) {
    await fanShowModal({
      title: '看山',
      content: `<div class="fan-ai-about"><p>看山是彧里的 AI 助手，喜欢听你脑子里冒出来的新念头。</p><p>它会先检索社区里的回答，再给出有参考来源的回复。回答由本地规则生成，仅供学习参考。</p></div>`,
      showCancel: false,
      confirmText: '知道了',
    });
    return;
  }
  if (e.target.closest('[data-act="history"]')) {
    fanShowToast('暂时没有更多历史对话', { type: 'info' });
    return;
  }
  if (e.target.closest('[data-act="new"]')) {
    if (!history.length) {
      fanShowToast('当前已经是新对话', { type: 'info' });
      return;
    }
    const ok = await fanShowModal({
      title: '开始新对话',
      content: '<p>当前对话记录将被清空，确定开始新对话吗？</p>',
      confirmText: '开始新对话',
      cancelText: '继续当前对话',
    });
    if (!ok) return;
    history = [];
    fanStorage.set('fan_ai_chat', []);
    renderChat();
    renderingWelcomeFallback();
    fanShowToast('已开始新对话', { type: 'success' });
  }
});

function renderingWelcomeFallback() {
  if (AI) {
    greetingEl.textContent = AI.greeting.title;
    suggestsEl.innerHTML = AI.suggests.map((s) => `
      <button type="button" class="fan-ai-suggest" data-act="suggest" data-text="${fanEscapeHtml(s.text)}">
        <span>${fanEscapeHtml(s.text)}</span>${fanSvgOf('arrowUpRight')}
      </button>`).join('');
  }
}

/* ---------- 启动 ---------- */
async function init() {
  renderChat();
  try {
    AI = await fanFetchAI();
  } catch (err) {
    chatEl.appendChild(fanRenderError('看山数据加载失败', init));
    return;
  }
  renderWelcome();
  welcomeEl.classList.toggle('is-hidden', history.length > 0);
  if (history.length) scrollToEnd(false);
}
init();
