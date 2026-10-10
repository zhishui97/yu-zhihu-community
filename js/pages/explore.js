/* ============================================================
   彧（yù）· 发现页
   分类 Tab 滑动指示器 / 栏目内搜索过滤 / 推荐网格 / 热榜
   圆桌 / 盐选 / 分类关注 / 骨架屏与空状态
   ============================================================ */

import { fetchCategories } from '../api.js';
import {
  initPage,
  svgOf,
  fanAvatar,
  showToast,
  renderEmpty,
  renderError,
} from '../components.js';
import { storage, formatNumber, escapeHtml, debounce } from '../utils.js';

/* ---------- 页面骨架：默认头部 + 右侧搜索入口 ---------- */
const { main } = initPage({
  navActive: 'explore',
  title: '发现',
  headerRight: `<button type="button" class="fan-icon-btn" data-goto="search.html" aria-label="前往搜索页">${svgOf('search')}</button>`,
});

/* ---------- 栏目配置 ---------- */
const TABS = [
  { key: 'recommend', label: '推荐' },
  { key: 'hot', label: '热榜' },
  { key: 'roundtable', label: '圆桌' },
  { key: 'yanxuan', label: '盐选' },
  { key: 'category', label: '分类' },
];

/* ---------- 封面渐变色板（纯 CSS 渐变，零图片资源） ---------- */
const COVERS = [
  'linear-gradient(135deg, #5b7cfa, #8a5cf6)',
  'linear-gradient(135deg, #ff9a62, #ff5d73)',
  'linear-gradient(135deg, #3ec9a7, #2ea6f2)',
  'linear-gradient(135deg, #f6b94b, #f57b4a)',
  'linear-gradient(135deg, #7a5cf6, #d94fd8)',
  'linear-gradient(135deg, #4d8bfe, #38d1c4)',
];

/* ---------- 状态 ---------- */
let categoriesData = null;                                    // fetch 缓存的全量数据
let currentTab = 'recommend';
let followedCats = storage.get('fan_followed_cats', []);       // 已关注的分类 id

/* ---------- 页面结构：吸顶 Tab + 搜索过滤 + 内容区 ---------- */
main.innerHTML = `
  <div class="fan-tabs fan-explore-tabs" id="exploreTabs" role="tablist" aria-label="发现栏目">
    ${TABS.map((t, i) => `
      <button type="button" class="fan-tabs__item${i === 0 ? ' is-active' : ''}" role="tab"
        data-tab="${t.key}" aria-selected="${i === 0}">${t.label}</button>`).join('')}
    <span class="fan-tabs__indicator" style="--tab-count:${TABS.length};--tab-index:0" aria-hidden="true"></span>
  </div>
  <div class="fan-explore-filter">
    <div class="fan-explore-filter__input-wrap">
      ${svgOf('search', 'fan-explore-filter__icon')}
      <input type="search" id="exploreFilter" class="fan-explore-filter__input"
        placeholder="搜索当前栏目" aria-label="搜索当前栏目" autocomplete="off">
    </div>
  </div>
  <div id="exploreList" aria-live="polite"></div>`;

/* ---------- 栏目切换 ---------- */
function switchTab(key) {
  currentTab = key;
  const tabsEl = document.getElementById('exploreTabs');
  const idx = TABS.findIndex((t) => t.key === key);
  tabsEl.querySelector('.fan-tabs__indicator').style.setProperty('--tab-index', idx);
  tabsEl.querySelectorAll('[data-tab]').forEach((btn) => {
    const active = btn.dataset.tab === key;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.getElementById('exploreFilter').value = '';
  renderTabContent(true);
}

document.getElementById('exploreTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]');
  if (btn && btn.dataset.tab !== currentTab) switchTab(btn.dataset.tab);
});

/* ---------- 搜索过滤（防抖 220ms） ---------- */
document.getElementById('exploreFilter').addEventListener('input', debounce(() => {
  renderTabContent(false);
}, 220));

function filterItems(list) {
  const kw = document.getElementById('exploreFilter').value.trim().toLowerCase();
  if (!kw) return list;
  return list.filter((item) => {
    const hay = [item.title, item.desc, item.excerpt, item.name, item.author?.name]
      .filter(Boolean).join(' ').toLowerCase();
    return hay.includes(kw);
  });
}

/* ---------- 数据加载 ---------- */
async function loadData() {
  const listEl = document.getElementById('exploreList');
  listEl.innerHTML = '';
  listEl.appendChild(renderSkeleton());
  try {
    categoriesData = await fetchCategories();
    renderTabContent(false);
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(renderError(err.message, loadData));
  }
}

function renderSkeleton() {
  const el = document.createElement('div');
  el.className = 'fan-explore-skeleton';
  el.innerHTML = Array.from({ length: 6 }, () => `
    <article class="fan-card fan-ex-sk" aria-hidden="true">
      <div class="fan-skeleton" style="width:100%;height:84px;border-radius:0"></div>
      <div class="fan-ex-sk__body">
        <div class="fan-skeleton" style="width:80%;height:14px"></div>
        <div class="fan-skeleton" style="width:55%;height:12px"></div>
      </div>
    </article>`).join('');
  return el;
}

/* ---------- 渲染当前栏目 ---------- */
function renderTabContent(withSkeleton) {
  const listEl = document.getElementById('exploreList');
  if (withSkeleton && currentTab !== 'hot' && currentTab !== 'yanxuan') {
    listEl.innerHTML = '';
    listEl.appendChild(renderSkeleton());
    window.setTimeout(() => {
      if (categoriesData) renderTabContent(false);
    }, 260);
    return;
  }
  if (!categoriesData) return;
  const items = filterItems(currentList());
  listEl.innerHTML = '';
  if (!items.length) {
    listEl.appendChild(renderEmpty({
      title: '没有找到相关内容',
      desc: '换个关键词试试，或切换到其他栏目看看',
      actionHTML: '<button type="button" class="fan-btn fan-btn--soft" data-clear-filter>清除搜索</button>',
    }));
    return;
  }
  listEl.appendChild(buildList(items));
}

function currentList() {
  return categoriesData[currentTab] || [];
}

/* ---------- 列表容器与条目 ---------- */
function buildList(items) {
  const wrap = document.createElement('div');
  if (currentTab === 'hot') {
    wrap.className = 'fan-card fan-ex-hotlist';
    wrap.innerHTML = items.map(buildItem).join('');
  } else if (currentTab === 'recommend' || currentTab === 'category') {
    wrap.className = 'fan-explore-grid';
    wrap.innerHTML = items.map(buildItem).join('');
  } else {
    wrap.className = 'fan-ex-list';
    wrap.innerHTML = items.map(buildItem).join('');
  }
  return wrap;
}

function buildItem(item, i) {
  const delay = i * 45;
  switch (currentTab) {
    case 'recommend': return recommendCard(item, delay);
    case 'hot': return hotRow(item, delay);
    case 'roundtable': return roundCard(item, delay);
    case 'yanxuan': return yanxuanRow(item, delay);
    case 'category': return categoryCard(item, delay);
    default: return '';
  }
}

function coverDecoHTML() {
  return `<svg class="fan-ex-card__cover-deco" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>
    <circle cx="50" cy="50" r="18" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.5" stroke-dasharray="3 6"/>
    <circle cx="78" cy="28" r="9" fill="rgba(255,255,255,.28)"/>
    <circle cx="26" cy="72" r="5" fill="rgba(255,255,255,.22)"/>
  </svg>`;
}

/* 推荐：双列网格卡片 */
function recommendCard(item, delay) {
  return `
  <article class="fan-card fan-card--hover fan-ex-card" style="animation-delay:${delay}ms" data-goto="question.html?id=${item.id}" role="link" tabindex="0">
    <div class="fan-ex-card__cover" style="background:${COVERS[item.cover % COVERS.length]}">
      ${coverDecoHTML()}
      <span class="fan-ex-card__type">${escapeHtml(item.type)}</span>
    </div>
    <div class="fan-ex-card__body">
      <h3 class="fan-ex-card__title">${escapeHtml(item.title)}</h3>
      <p class="fan-ex-card__desc">${escapeHtml(item.desc)}</p>
      <div class="fan-ex-card__foot">
        <span class="fan-ex-card__author">${fanAvatar(item.author.name, item.author.seed, 20)}${escapeHtml(item.author.name)}</span>
        <span class="fan-ex-card__likes">${svgOf('heart')}${formatNumber(item.likes)}</span>
      </div>
    </div>
  </article>`;
}

/* 热榜：排名行（前三名渐变数字） */
const TREND_ICON = { up: 'trendingUp', down: 'trendingDown', same: 'minus' };

function hotRow(item, delay) {
  const trend = TREND_ICON[item.trend] || 'minus';
  return `
  <article class="fan-ex-hot" style="animation-delay:${delay}ms" data-goto="question.html?id=${item.rank}" role="link" tabindex="0">
    <span class="fan-ex-hot__rank${item.rank <= 3 ? ' is-top' : ''}">${item.rank}</span>
    <div class="fan-ex-hot__body">
      <h3 class="fan-ex-hot__title">${escapeHtml(item.title)}</h3>
      <p class="fan-ex-hot__excerpt">${escapeHtml(item.excerpt)}</p>
      <span class="fan-ex-hot__heat ${item.trend === 'up' ? 'is-up' : item.trend === 'down' ? 'is-down' : ''}">
        ${svgOf(trend)}${formatNumber(item.heat)} 热度</span>
    </div>
  </article>`;
}

/* 圆桌：渐变图标 + 主持人头像组 */
function roundCard(item, delay) {
  return `
  <article class="fan-card fan-card--hover fan-ex-round" style="animation-delay:${delay}ms;--theme:${COVERS[item.theme % COVERS.length]}" data-goto="question.html?id=${item.id}" role="link" tabindex="0">
    <div class="fan-ex-round__head">
      <span class="fan-ex-round__icon">${svgOf('diamond')}</span>
      <h3 class="fan-ex-round__title">${escapeHtml(item.title)}</h3>
    </div>
    <p class="fan-ex-round__desc">${escapeHtml(item.desc)}</p>
    <div class="fan-ex-round__foot">
      <span class="fan-ex-round__hosts">
        ${item.hosts.map((h) => fanAvatar(h.name, h.seed, 22)).join('')}
        ${escapeHtml(item.hosts.map((h) => h.name).join('、'))}
      </span>
      <span class="fan-ex-round__meta">${formatNumber(item.answers)} 回答 · ${formatNumber(item.follows)} 关注</span>
    </div>
  </article>`;
}

/* 盐选：封面图标 + 价格标签 */
function yanxuanRow(item, delay) {
  const free = item.price === '免费';
  return `
  <article class="fan-card fan-ex-yx" style="animation-delay:${delay}ms">
    <div class="fan-ex-yx__cover" style="background:${COVERS[item.cover % COVERS.length]}">${svgOf(item.type === '盐选课程' ? 'award' : 'book')}</div>
    <div class="fan-ex-yx__body">
      <span class="fan-tag fan-tag--warn">${escapeHtml(item.type)}</span>
      <h3 class="fan-ex-yx__title">${escapeHtml(item.title)}</h3>
      <p class="fan-ex-yx__desc">${escapeHtml(item.author)} · ${escapeHtml(item.desc)}</p>
    </div>
    <span class="fan-ex-yx__price${free ? ' is-free' : ''}">${escapeHtml(item.price)}</span>
  </article>`;
}

/* 分类：彩色图标 + 关注按钮 */
function categoryCard(item, delay) {
  const followed = followedCats.includes(item.id);
  return `
  <article class="fan-card fan-card--hover fan-ex-cat" style="animation-delay:${delay}ms">
    <div class="fan-ex-cat__icon" style="background:${item.color}1f;color:${item.color}">${svgOf(item.icon)}</div>
    <h3 class="fan-ex-cat__name">${escapeHtml(item.name)}</h3>
    <p class="fan-ex-cat__desc">${escapeHtml(item.desc)}</p>
    <div class="fan-ex-cat__foot">
      <span class="fan-ex-cat__follows">${formatNumber(item.follows)} 关注</span>
      <button type="button" class="fan-btn fan-btn--sm ${followed ? 'fan-btn--ghost' : 'fan-btn--soft'}" data-act="follow-cat" data-id="${item.id}">${followed ? '已关注' : '+ 关注'}</button>
    </div>
  </article>`;
}

/* ---------- 分类关注 / 清除过滤 ---------- */
main.addEventListener('click', (e) => {
  const followBtn = e.target.closest('[data-act="follow-cat"]');
  if (followBtn) {
    const id = followBtn.dataset.id;
    const followed = followedCats.includes(id);
    followedCats = followed ? followedCats.filter((x) => x !== id) : [...followedCats, id];
    storage.set('fan_followed_cats', followedCats);
    followBtn.classList.toggle('fan-btn--soft', !followed);
    followBtn.classList.toggle('fan-btn--ghost', followed);
    followBtn.textContent = followed ? '已关注' : '+ 关注';
    showToast(followed ? '已关注该分类' : '已取消关注', { type: followed ? 'success' : 'info' });
    return;
  }
  const clearBtn = e.target.closest('[data-clear-filter]');
  if (clearBtn) {
    document.getElementById('exploreFilter').value = '';
    renderTabContent(false);
  }
});

/* ---------- 启动 ---------- */
loadData();
