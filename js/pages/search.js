/* 24002120314 樊博 · 2026-12-09 */
/* ============================================================
   彧（yù）· 搜索页
   顶部大搜索卡 / 历史搜索 / 猜你想搜 / 搜索发现 / 按住提问
   实时过滤 / 关键词高亮 / 空状态与错误重试
   ============================================================ */

import { fanFetchQuestions } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanShowModal,
  fanShowToast,
  fanRenderEmpty,
  fanRenderError,
} from '../components.js';
import {
  fanStorage,
  fanFormatNumber,
  fanEscapeHtml,
  fanEscapeRegExp,
  fanDebounce,
  fanGetQueryParam,
} from '../utils.js';

/* ---------- 顶部大搜索卡（返回 + 输入 + AI 搜索 + 搜索按钮） ---------- */
const { main, header } = fanInitPage({
  nav: false,
  headerCustom: `
    <div class="fan-search-hero">
      <div class="fan-search-hero__field">
        <button type="button" class="fan-search-back" data-back aria-label="返回上一页">${fanSvgOf('chevronLeft')}</button>
        <input type="search" id="fanSearchInput" class="fan-search-hero__input"
          placeholder="搜索问题、话题、关键词" aria-label="搜索内容" autocomplete="off">
      </div>
      <div class="fan-search-hero__actions">
        <button type="button" class="fan-search-ai" data-act="ai-toggle" aria-pressed="false">
          <span class="fan-search-ai__spark">${fanSvgOf('sparkle')}</span>
          <span>AI 搜索</span>
          <span class="fan-search-toggle" aria-hidden="true"><i></i></span>
        </button>
        <button type="button" class="fan-search-submit" data-act="go">搜索</button>
      </div>
    </div>`,
});

header.classList.add('fan-header--search');
main.classList.add('fan-search-main');

const fanEyeOffSvg = '<svg class="fan-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.5 5.3A10.7 10.7 0 0 1 12 5c5.7 0 9 7 9 7a17 17 0 0 1-3.2 4.2"/><path d="M6.3 6.3C3.5 8.2 2 11 2 11s3.5 7 10 7a10.6 10.6 0 0 0 4.3-.9"/></svg>';

const fanSampleHistory = ['如何高效学习前端开发', 'AI 学习工具', '时间管理', '知识管理体系', '图书馆资源'];

const fanGuess = [
  { text: '长期熬夜的人后来怎么样了', hot: true },
  { text: '为什么英语表达不了汉语', hot: false },
  { text: '如何高效利用图书馆', hot: false },
  { text: 'AI 学习工具真的有用吗', hot: true },
  { text: '如何建立知识管理体系', hot: false },
  { text: '旅行真的能让人找到自我吗', hot: false },
  { text: '大学生如何建立稳定作息', hot: false },
  { text: '如何评价小米 15 Ultra', hot: false },
];

const fanDiscover = [
  { text: '长期熬夜的人，后来都怎么样了？', heat: '602 万', tag: '热', dot: 'hot' },
  { text: '为什么英语表达不了汉语中「良揪」「Q弹」「筋道」等概念？', heat: '527 万', tag: '热', dot: 'hot' },
  { text: '如何高效利用图书馆资源完成论文写作？', heat: '449 万', tag: '新', dot: 'new' },
  { text: '为什么越来越多的人开始选择极简生活？', heat: '372 万', tag: '', dot: 'gray' },
  { text: '普通人如何建立自己的知识管理体系？', heat: '367 万', tag: '', dot: 'gray' },
  { text: '旅行真的能让人找到自我吗？', heat: '362 万', tag: '新', dot: 'new' },
  { text: '大学生如何在大学期间建立稳定作息？', heat: '352 万', tag: '', dot: 'gray' },
  { text: '如何评价小米 15 Ultra 的影像系统？', heat: '309 万', tag: '热', dot: 'hot' },
  { text: '有哪些适合大学生的高质量免费学习资源？', heat: '298 万', tag: '新', dot: 'new' },
];

let fanQuestionsCache = null;
let fanCurrentKw = '';
let fanAiEnabled = false;
let fanShowAllHistory = false;

main.innerHTML = `<div id="fanSearchBody" aria-live="polite"></div>`;

const fanInput = document.getElementById('fanSearchInput');
const fanBody = document.getElementById('fanSearchBody');
const fanAiBtn = header.querySelector('[data-act="ai-toggle"]');

function fanGetHistory() {
  const stored = fanStorage.get('fan_search_history', null);
  return Array.isArray(stored) ? stored : fanSampleHistory;
}

/* ---------- 初始面板：历史 / 猜你想搜 / 搜索发现 ---------- */
function fanRenderInitial() {
  const history = fanGetHistory();
  const visibleHistory = fanShowAllHistory ? history : history.slice(0, 3);
  const historyHTML = visibleHistory.length
    ? visibleHistory.map((h, i) => `
        <button type="button" class="fan-search-history__chip${i === 0 ? ' is-wide' : ''}" data-chip="${fanEscapeHtml(h)}">${fanEscapeHtml(h)}</button>`).join('')
    : '<p class="fan-search-empty">暂无搜索历史</p>';

  fanBody.innerHTML = `
    <section class="fan-search-section">
      <h2 class="fan-search-title">
        <span class="fan-search-title__bar" aria-hidden="true"></span>
        <span>历史搜索</span>
        ${history.length ? `<button type="button" class="fan-search-title__action" data-act="clear-history" aria-label="清空搜索历史">${fanSvgOf('trash')}</button>` : ''}
      </h2>
      <div class="fan-search-history">
        ${historyHTML}
        ${history.length > 3 ? `<button type="button" class="fan-search-more" data-act="more-history" aria-label="${fanShowAllHistory ? '收起历史' : '展开历史'}">${fanSvgOf('chevronDown')}</button>` : ''}
      </div>
    </section>

    <section class="fan-search-section">
      <h2 class="fan-search-title">
        <span class="fan-search-title__bar" aria-hidden="true"></span>
        <span>猜你想搜</span>
        <span class="fan-search-title__actions">
          <button type="button" class="fan-search-iconbtn" data-act="refresh-guess" aria-label="换一换">${fanSvgOf('refresh')}</button>
          <button type="button" class="fan-search-iconbtn" data-act="toggle-guess" aria-label="隐藏猜你想搜">${fanEyeOffSvg}</button>
        </span>
      </h2>
      <div class="fan-search-guess" id="fanGuessGrid">
        ${fanGuess.map((item) => `
          <button type="button" class="fan-search-guess__item" data-chip="${fanEscapeHtml(item.text)}">
            <span class="fan-search-guess__text">${fanEscapeHtml(item.text)}</span>
            ${item.hot ? '<span class="fan-search-tag fan-search-tag--hot">热</span>' : ''}
          </button>`).join('')}
      </div>
    </section>

    <section class="fan-search-section fan-search-discover">
      <h2 class="fan-search-title fan-search-title--discover">
        <span class="fan-search-title__bar" aria-hidden="true"></span>
        <span>搜索发现</span>
      </h2>
      <div class="fan-search-discover__list">
        ${fanDiscover.map((item) => `
          <button type="button" class="fan-search-discover__row" data-chip="${fanEscapeHtml(item.text)}">
            <span class="fan-search-discover__dot fan-search-discover__dot--${item.dot}" aria-hidden="true"></span>
            <span class="fan-search-discover__title">${fanEscapeHtml(item.text)}</span>
            <span class="fan-search-discover__heat">${item.heat}</span>
            ${item.tag ? `<span class="fan-search-tag fan-search-tag--${item.tag === '热' ? 'hot' : 'new'}">${item.tag}</span>` : '<span class="fan-search-tag fan-search-tag--blank"></span>'}
          </button>`).join('')}
      </div>
    </section>

    <button type="button" class="fan-search-ask" data-act="ask">
      ${fanSvgOf('mic')}<span>按住提问</span>
    </button>`;
}

/* ---------- 搜索历史 ---------- */
function fanSaveHistory(kw) {
  const history = fanGetHistory();
  const next = [kw, ...history.filter((h) => h !== kw)].slice(0, 8);
  fanStorage.set('fan_search_history', next);
  fanShowAllHistory = false;
}

function fanSubmitSearch() {
  const kw = fanInput.value.trim();
  if (!kw) {
    fanShowToast('请输入搜索关键词', { type: 'error' });
    fanInput.focus();
    return;
  }
  fanSaveHistory(kw);
  fanCurrentKw = kw;
  fanPerformSearch(kw);
}

/* ---------- 实时搜索 ---------- */
fanInput.addEventListener('input', fanDebounce(() => {
  const kw = fanInput.value.trim();
  if (!kw) {
    fanCurrentKw = '';
    fanRenderInitial();
    return;
  }
  fanCurrentKw = kw;
  fanPerformSearch(kw);
}, 250));

async function fanPerformSearch(kw) {
  if (!fanQuestionsCache) {
    fanBody.innerHTML = `
      <article class="fan-card fan-search-result" aria-hidden="true">
        <div class="fan-skeleton" style="width:86%;height:15px"></div>
        <div class="fan-skeleton" style="width:100%;height:12px;margin-top:10px"></div>
        <div class="fan-skeleton" style="width:64%;height:12px;margin-top:8px"></div>
      </article>`.repeat(4);
    try {
      fanQuestionsCache = await fanFetchQuestions();
    } catch (err) {
      fanBody.innerHTML = '';
      fanBody.appendChild(fanRenderError(err.message, () => fanPerformSearch(kw)));
      return;
    }
  }
  const list = fanQuestionsCache.list || [];
  const kwLower = kw.toLowerCase();
  const results = list.filter((q) =>
    [q.title, q.excerpt, q.category, ...(q.tags || [])].join(' ').toLowerCase().includes(kwLower));
  fanRenderResults(kw, results);
}

/* ---------- 结果渲染 ---------- */
function fanHighlight(text, kw) {
  const safe = fanEscapeHtml(text);
  if (!kw) return safe;
  const safeKw = fanEscapeHtml(kw);
  return safe.replace(new RegExp(fanEscapeRegExp(safeKw), 'gi'), (m) => `<mark class="fan-search-mark">${m}</mark>`);
}

function fanRenderResults(kw, results) {
  if (!results.length) {
    fanBody.innerHTML = '';
    fanBody.appendChild(fanRenderEmpty({
      title: '没有找到相关内容',
      desc: `没有与「${fanEscapeHtml(kw)}」相关的问题，换个关键词试试`,
      actionHTML: '<button type="button" class="fan-btn fan-btn--soft" data-act="back-initial">返回搜索首页</button>',
    }));
    return;
  }
  fanBody.innerHTML = `
    <p class="fan-search-result-count">共找到 <b>${results.length}</b> 条相关结果</p>
    <div class="fan-search-results">
      ${results.map((q, i) => fanResultCard(q, kw, i)).join('')}
    </div>`;
}

function fanResultCard(q, kw, i) {
  return `
  <article class="fan-card fan-card--hover fan-search-result" style="animation-delay:${i * 40}ms" data-goto="question.html?id=${q.id}" role="link" tabindex="0">
    <h3 class="fan-search-result__title">${fanHighlight(q.title, kw)}</h3>
    <p class="fan-search-result__excerpt">${fanHighlight(q.excerpt, kw)}</p>
    <p class="fan-search-result__meta">
      <span>${fanSvgOf('comment')}${fanFormatNumber(q.answers)} 回答</span>
      <span>${fanSvgOf('heart')}${fanFormatNumber(q.likes)} 赞同</span>
      <span>${fanEscapeHtml(q.category)}</span>
    </p>
  </article>`;
}

/* ---------- 顶部搜索卡交互 ---------- */
header.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="go"]')) {
    fanSubmitSearch();
    return;
  }
  if (e.target.closest('[data-act="ai-toggle"]')) {
    fanAiEnabled = !fanAiEnabled;
    fanAiBtn.classList.toggle('is-on', fanAiEnabled);
    fanAiBtn.setAttribute('aria-pressed', String(fanAiEnabled));
    fanShowToast(fanAiEnabled ? 'AI 搜索演示开关已开启' : 'AI 搜索已关闭');
  }
});

/* ---------- 主内容交互 ---------- */
main.addEventListener('click', async (e) => {
  const chip = e.target.closest('[data-chip]');
  if (chip) {
    const kw = chip.dataset.chip;
    fanInput.value = kw;
    fanSaveHistory(kw);
    fanCurrentKw = kw;
    fanPerformSearch(kw);
    return;
  }
  if (e.target.closest('[data-act="clear-history"]')) {
    const ok = await fanShowModal({
      title: '清空搜索历史',
      content: '<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">将删除全部搜索历史记录，此操作不可恢复。</p>',
      confirmText: '清空',
    });
    if (ok) {
      fanStorage.set('fan_search_history', []);
      fanShowAllHistory = false;
      fanRenderInitial();
      fanShowToast('搜索历史已清空', { type: 'success' });
    }
    return;
  }
  if (e.target.closest('[data-act="more-history"]')) {
    fanShowAllHistory = !fanShowAllHistory;
    fanRenderInitial();
    return;
  }
  if (e.target.closest('[data-act="refresh-guess"]')) {
    fanRenderInitial();
    fanShowToast('已换一批', { type: 'success' });
    return;
  }
  if (e.target.closest('[data-act="toggle-guess"]')) {
    const grid = document.getElementById('fanGuessGrid');
    if (grid) {
      grid.hidden = !grid.hidden;
      fanShowToast(grid.hidden ? '已隐藏猜你想搜' : '已显示猜你想搜');
    }
    return;
  }
  if (e.target.closest('[data-act="back-initial"]')) {
    fanInput.value = '';
    fanCurrentKw = '';
    fanRenderInitial();
    return;
  }
  if (e.target.closest('[data-act="ask"]')) {
    fanShowToast('按住提问（演示入口）');
    return;
  }
  if (e.target.closest('.fan-search-result') && fanCurrentKw) {
    fanSaveHistory(fanCurrentKw);
  }
});

fanInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    fanSubmitSearch();
  }
});

/* ---------- 启动：首页搜索栏 ?q= 直达结果 ---------- */
const fanInitialKw = (fanGetQueryParam('q') || '').trim();
if (fanInitialKw) {
  fanInput.value = fanInitialKw;
  fanCurrentKw = fanInitialKw;
  fanSaveHistory(fanInitialKw);
  fanPerformSearch(fanInitialKw);
} else {
  fanRenderInitial();
}
