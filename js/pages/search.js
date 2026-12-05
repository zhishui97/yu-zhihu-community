/* 24002120314 樊博 · 2026-12-04 */
/* ============================================================
   彧（yù）· 搜索页
   头部内联搜索栏 / 搜索历史与热门搜索
   防抖实时过滤 / 关键词高亮 / 空状态与骨架屏
   ============================================================ */

import { fetchQuestions } from '../api.js';
import {
  initPage,
  svgOf,
  showModal,
  showToast,
  renderEmpty,
  renderError,
} from '../components.js';
import { storage, formatNumber, escapeHtml, escapeRegExp, debounce, getQueryParam } from '../utils.js';

/* ---------- 页面骨架：返回 + 内联搜索栏 ---------- */
const { main } = initPage({
  back: true,
  nav: false,
  headerCustom: `
    <div class="fan-header__inner">
      <button type="button" class="fan-header__back" data-back aria-label="返回上一页">${svgOf('chevronLeft')}</button>
      <div class="fan-search-bar">
        ${svgOf('search', 'fan-search-bar__icon')}
        <input type="search" id="searchInput" class="fan-search-bar__input"
          placeholder="搜索问题、话题、关键词" aria-label="搜索内容" autocomplete="off">
        <button type="button" class="fan-search-bar__clear" id="searchClear" data-act="clear-input" hidden aria-label="清空输入">${svgOf('close', 'fan-icon')}</button>
      </div>
      <button type="button" class="fan-search-go" id="searchGo" data-act="go">搜索</button>
    </div>`,
});

const HOT_KEYWORDS = ['如何高效学习', 'AI 学习工具', '前端开发', '时间管理', '考研上岸', '图书馆', '深色模式', '知识管理'];

let questionsCache = null;   // fetch 缓存，只请求一次
let currentKw = '';

main.innerHTML = `<div id="searchBody" aria-live="polite"></div>`;

const input = document.getElementById('searchInput');
const clearBtn = document.getElementById('searchClear');
const body = document.getElementById('searchBody');

/* ---------- 初始面板：历史 + 热门 ---------- */
function renderInitial() {
  const history = storage.get('fan_search_history', []);
  body.innerHTML = `
    <section>
      <h2 class="fan-search-panel__title">搜索历史
        ${history.length ? `<button type="button" class="fan-search-panel__clear" data-act="clear-history">${svgOf('trash')}清空</button>` : ''}
      </h2>
      <div class="fan-search-chips">
        ${history.length
          ? history.map((h) => `<button type="button" class="fan-search-chip" data-chip="${escapeHtml(h)}">${svgOf('clock')}${escapeHtml(h)}</button>`).join('')
          : '<p style="font-size:12.5px;color:var(--fan-text-3)">暂无搜索历史，试试下面的热门搜索吧</p>'}
      </div>
    </section>
    <section>
      <h2 class="fan-search-panel__title">热门搜索</h2>
      <div class="fan-card fan-search-hotlist">
        ${HOT_KEYWORDS.map((t, i) => `
          <button type="button" class="fan-search-hot" data-chip="${escapeHtml(t)}">
            <span class="fan-search-hot__rank${i < 3 ? ' is-top' : ''}">${i + 1}</span>
            <span class="fan-search-hot__title">${escapeHtml(t)}</span>
            <span class="fan-search-hot__heat">${formatNumber(12000 - i * 1370)} 热度</span>
          </button>`).join('')}
      </div>
    </section>`;
}

/* ---------- 搜索历史 ---------- */
function saveHistory(kw) {
  const history = storage.get('fan_search_history', []);
  storage.set('fan_search_history', [kw, ...history.filter((h) => h !== kw)].slice(0, 8));
}

/* ---------- 防抖实时搜索 ---------- */
input.addEventListener('input', debounce(() => {
  clearBtn.hidden = !input.value;
  const kw = input.value.trim();
  if (!kw) {
    currentKw = '';
    renderInitial();
    return;
  }
  currentKw = kw;
  performSearch(kw);
}, 250));

async function performSearch(kw) {
  if (!questionsCache) {
    body.innerHTML = `
      <article class="fan-card fan-search-result" aria-hidden="true">
        <div class="fan-skeleton" style="width:86%;height:15px"></div>
        <div class="fan-skeleton" style="width:100%;height:12px;margin-top:10px"></div>
        <div class="fan-skeleton" style="width:64%;height:12px;margin-top:8px"></div>
      </article>`.repeat(4);
    try {
      questionsCache = await fetchQuestions();
    } catch (err) {
      body.innerHTML = '';
      body.appendChild(renderError(err.message, () => performSearch(kw)));
      return;
    }
  }
  const list = questionsCache.list || [];
  const kwLower = kw.toLowerCase();
  const results = list.filter((q) =>
    [q.title, q.excerpt, q.category, ...(q.tags || [])].join(' ').toLowerCase().includes(kwLower));
  renderResults(kw, results);
}

/* ---------- 结果渲染（关键词高亮） ---------- */
function highlight(text, kw) {
  const safe = escapeHtml(text);
  if (!kw) return safe;
  const safeKw = escapeHtml(kw);
  return safe.replace(new RegExp(escapeRegExp(safeKw), 'gi'), (m) => `<mark class="fan-search-mark">${m}</mark>`);
}

function renderResults(kw, results) {
  if (!results.length) {
    body.innerHTML = '';
    body.appendChild(renderEmpty({
      title: '没有找到相关内容',
      desc: `没有与「${escapeHtml(kw)}」相关的问题，换个关键词试试`,
      actionHTML: '<button type="button" class="fan-btn fan-btn--soft" data-act="back-initial">返回搜索首页</button>',
    }));
    return;
  }
  body.innerHTML = `
    <p style="margin:2px 2px 12px;font-size:13px;color:var(--fan-text-3)">共找到 <b style="color:var(--fan-primary)">${results.length}</b> 条相关结果</p>
    <div class="fan-search-results">
      ${results.map((q, i) => resultCard(q, kw, i)).join('')}
    </div>`;
}

function resultCard(q, kw, i) {
  return `
  <article class="fan-card fan-card--hover fan-search-result" style="animation-delay:${i * 40}ms" data-goto="question.html?id=${q.id}" role="link" tabindex="0">
    <h3 class="fan-search-result__title">${highlight(q.title, kw)}</h3>
    <p class="fan-search-result__excerpt">${highlight(q.excerpt, kw)}</p>
    <p class="fan-search-result__meta">
      <span>${svgOf('comment')}${formatNumber(q.answers)} 回答</span>
      <span>${svgOf('heart')}${formatNumber(q.likes)} 赞同</span>
      <span>${escapeHtml(q.category)}</span>
    </p>
  </article>`;
}

/* ---------- 交互委托 ---------- */
main.addEventListener('click', async (e) => {
  /* 清空输入 */
  if (e.target.closest('[data-act="clear-input"]')) {
    input.value = '';
    clearBtn.hidden = true;
    currentKw = '';
    renderInitial();
    input.focus();
    return;
  }
  /* 搜索按钮 / 回车提交 */
  if (e.target.closest('[data-act="go"]') || e.target.closest('[data-act="go"]')) {
    const kw = input.value.trim();
    if (!kw) {
      showToast('请输入搜索关键词', { type: 'error' });
      return;
    }
    saveHistory(kw);
    currentKw = kw;
    performSearch(kw);
    return;
  }
  /* 历史 / 热门词点击 */
  const chip = e.target.closest('[data-chip]');
  if (chip) {
    const kw = chip.dataset.chip;
    input.value = kw;
    clearBtn.hidden = false;
    saveHistory(kw);
    currentKw = kw;
    performSearch(kw);
    return;
  }
  /* 清空历史 */
  if (e.target.closest('[data-act="clear-history"]')) {
    const ok = await showModal({
      title: '清空搜索历史',
      content: '<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">将删除全部搜索历史记录，此操作不可恢复。</p>',
      confirmText: '清空',
    });
    if (ok) {
      storage.remove('fan_search_history');
      renderInitial();
      showToast('搜索历史已清空', { type: 'success' });
    }
    return;
  }
  /* 空状态返回 */
  if (e.target.closest('[data-act="back-initial"]')) {
    input.value = '';
    clearBtn.hidden = true;
    currentKw = '';
    renderInitial();
    return;
  }
  /* 点击结果时记录关键词 */
  if (e.target.closest('.fan-search-result') && currentKw) {
    saveHistory(currentKw);
  }
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    const kw = input.value.trim();
    if (!kw) {
      showToast('请输入搜索关键词', { type: 'error' });
      return;
    }
    saveHistory(kw);
    currentKw = kw;
    performSearch(kw);
  }
});

/* ---------- 启动：支持首页搜索栏通过 ?q= 直达结果 ---------- */
const initialKw = (getQueryParam('q') || '').trim();
if (initialKw) {
  input.value = initialKw;
  clearBtn.hidden = false;
  currentKw = initialKw;
  saveHistory(initialKw);
  performSearch(initialKw);
} else {
  renderInitial();
  input.focus();
}
