/* 24002120314 樊博 · 2026-12-04 */
/* ============================================================
   彧（yù）· 发现页
   顶部活动轮播 / 分类 Tab 滑动指示器 / 栏目内搜索过滤 / 推荐网格 / 热榜
   圆桌 / 盐选 / 分类关注 / 骨架屏与空状态
   ============================================================ */

import { fanFetchCategories } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanAvatar,
  fanShowToast,
  fanRenderEmpty,
  fanRenderError,
} from '../components.js';
import { fanStorage, fanFormatNumber, fanEscapeHtml, fanDebounce } from '../utils.js';

/* ---------- 页面骨架：默认头部 + 右侧搜索入口 ---------- */
const { main } = fanInitPage({
  navActive: 'explore',
  title: '发现',
  headerRight: `<button type="button" class="fan-icon-btn" data-goto="search.html" aria-label="前往搜索页">${fanSvgOf('search')}</button>`,
});

/* ---------- 栏目配置 ---------- */
const fanTabs = [
  { key: 'recommend', label: '推荐' },
  { key: 'hot', label: '热榜' },
  { key: 'roundtable', label: '圆桌' },
  { key: 'yanxuan', label: '盐选' },
  { key: 'category', label: '分类' },
];

/* ---------- 封面渐变色板（纯 CSS 渐变，零图片资源） ---------- */
const fanCovers = [
  'linear-gradient(135deg, #5b7cfa, #8a5cf6)',
  'linear-gradient(135deg, #ff9a62, #ff5d73)',
  'linear-gradient(135deg, #3ec9a7, #2ea6f2)',
  'linear-gradient(135deg, #f6b94b, #f57b4a)',
  'linear-gradient(135deg, #7a5cf6, #d94fd8)',
  'linear-gradient(135deg, #4d8bfe, #38d1c4)',
];

/* ---------- 顶部活动轮播数据（纯 CSS/SVG 绘制，零图片资源） ---------- */
const fanBanners = [
  {
    chip: '每日一问 · 圆桌',
    title: '今天，你有什么新发现？',
    sub: '与 320 万人一起讨论',
    bg: 'linear-gradient(135deg, #5b7cfa 0%, #8a5cf6 100%)',
    deco: `<svg class="fan-carousel__deco" viewBox="0 0 140 140" aria-hidden="true">
      <circle cx="70" cy="70" r="56" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1.5"/>
      <circle cx="70" cy="70" r="38" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.5" stroke-dasharray="4 7"/>
      <circle cx="70" cy="32" r="7" fill="rgba(255,255,255,.9)"/>
      <circle cx="70" cy="70" r="4" fill="rgba(255,255,255,.7)"/>
      <circle cx="97" cy="88" r="10" fill="rgba(255,255,255,.16)"/>
      <circle cx="43" cy="94" r="6" fill="rgba(255,255,255,.22)"/>
    </svg>`,
  },
  {
    chip: '热榜 TOP 1',
    title: 'AI 时代，我们如何学习？',
    sub: '2.4 万人在看 · 随时加入讨论',
    bg: 'linear-gradient(135deg, #ff9a62 0%, #ff5d73 100%)',
    deco: `<svg class="fan-carousel__deco" viewBox="0 0 140 140" aria-hidden="true">
      <rect x="30" y="30" width="64" height="64" rx="18" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="2"/>
      <rect x="48" y="48" width="64" height="64" rx="18" fill="rgba(255,255,255,.12)"/>
      <circle cx="108" cy="38" r="8" fill="rgba(255,255,255,.85)"/>
      <circle cx="36" cy="104" r="5" fill="rgba(255,255,255,.4)"/>
    </svg>`,
  },
  {
    chip: '盐选专栏上新',
    title: '高效学习法：像学霸一样思考',
    sub: '会员免费读 · 点击查看',
    bg: 'linear-gradient(135deg, #3ec9a7 0%, #2ea6f2 100%)',
    deco: `<svg class="fan-carousel__deco" viewBox="0 0 140 140" aria-hidden="true">
      <path d="M10 70c20-26 40 26 60 0s40 26 60 0" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="2" stroke-linecap="round"/>
      <path d="M10 92c20-26 40 26 60 0s40 26 60 0" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-linecap="round"/>
      <path d="M10 48c20-26 40 26 60 0s40 26 60 0" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-linecap="round"/>
      <circle cx="112" cy="22" r="6" fill="rgba(255,255,255,.8)"/>
    </svg>`,
  },
];

/* ---------- 状态 ---------- */
let fanCategoriesData = null;                                    // fetch 缓存的全量数据
let fanCurrentTab = 'recommend';
let fanFollowedCats = fanStorage.get('fan_followed_cats', []);       // 已关注的分类 id

/* ---------- 页面结构：活动轮播 + 吸顶 Tab + 搜索过滤 + 内容区 ---------- */
main.innerHTML = `
  ${fanCarouselHTML()}
  <div class="fan-tabs fan-explore-tabs" id="fanExploreTabs" role="tablist" aria-label="发现栏目">
    ${fanTabs.map((t, i) => `
      <button type="button" class="fan-tabs__item${i === 0 ? ' is-active' : ''}" role="tab"
        data-tab="${t.key}" aria-selected="${i === 0}">${t.label}</button>`).join('')}
    <span class="fan-tabs__indicator" style="--tab-count:${fanTabs.length};--tab-index:0" aria-hidden="true"></span>
  </div>
  <div class="fan-explore-filter">
    <div class="fan-explore-filter__input-wrap">
      ${fanSvgOf('search', 'fan-explore-filter__icon')}
      <input type="search" id="fanExploreFilter" class="fan-explore-filter__input"
        placeholder="搜索当前栏目" aria-label="搜索当前栏目" autocomplete="off">
    </div>
  </div>
  <div id="fanExploreList" aria-live="polite"></div>`;

/* ---------- 栏目切换 ---------- */
function fanSwitchTab(key) {
  fanCurrentTab = key;
  const tabsEl = document.getElementById('fanExploreTabs');
  const idx = fanTabs.findIndex((t) => t.key === key);
  tabsEl.querySelector('.fan-tabs__indicator').style.setProperty('--tab-index', idx);
  tabsEl.querySelectorAll('[data-tab]').forEach((btn) => {
    const active = btn.dataset.tab === key;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.getElementById('fanExploreFilter').value = '';
  fanRenderTabContent(true);
}

document.getElementById('fanExploreTabs').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tab]');
  if (btn && btn.dataset.tab !== fanCurrentTab) fanSwitchTab(btn.dataset.tab);
});

/* ---------- 搜索过滤（防抖 220ms） ---------- */
document.getElementById('fanExploreFilter').addEventListener('input', fanDebounce(() => {
  fanRenderTabContent(false);
}, 220));

function fanFilterItems(list) {
  const kw = document.getElementById('fanExploreFilter').value.trim().toLowerCase();
  if (!kw) return list;
  return list.filter((item) => {
    const hay = [item.title, item.desc, item.excerpt, item.name, item.author?.name]
      .filter(Boolean).join(' ').toLowerCase();
    return hay.includes(kw);
  });
}

/* ---------- 数据加载 ---------- */
async function fanLoadData() {
  const listEl = document.getElementById('fanExploreList');
  listEl.innerHTML = '';
  listEl.appendChild(fanRenderSkeleton());
  try {
    fanCategoriesData = await fanFetchCategories();
    fanRenderTabContent(false);
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderError(err.message, fanLoadData));
  }
}

function fanRenderSkeleton() {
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
function fanRenderTabContent(withSkeleton) {
  const listEl = document.getElementById('fanExploreList');
  if (withSkeleton && fanCurrentTab !== 'hot' && fanCurrentTab !== 'yanxuan') {
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderSkeleton());
    window.setTimeout(() => {
      if (fanCategoriesData) fanRenderTabContent(false);
    }, 260);
    return;
  }
  if (!fanCategoriesData) return;
  const items = fanFilterItems(fanCurrentList());
  listEl.innerHTML = '';
  if (!items.length) {
    listEl.appendChild(fanRenderEmpty({
      title: '没有找到相关内容',
      desc: '换个关键词试试，或切换到其他栏目看看',
      actionHTML: '<button type="button" class="fan-btn fan-btn--soft" data-clear-filter>清除搜索</button>',
    }));
    return;
  }
  listEl.appendChild(fanBuildList(items));
}

function fanCurrentList() {
  return fanCategoriesData[fanCurrentTab] || [];
}

/* ---------- 列表容器与条目 ---------- */
function fanBuildList(items) {
  const wrap = document.createElement('div');
  if (fanCurrentTab === 'hot') {
    wrap.className = 'fan-card fan-ex-hotlist';
    wrap.innerHTML = items.map(fanBuildItem).join('');
  } else if (fanCurrentTab === 'recommend' || fanCurrentTab === 'category') {
    wrap.className = 'fan-explore-grid';
    wrap.innerHTML = items.map(fanBuildItem).join('');
  } else {
    wrap.className = 'fan-ex-list';
    wrap.innerHTML = items.map(fanBuildItem).join('');
  }
  return wrap;
}

function fanBuildItem(item, i) {
  const delay = i * 45;
  switch (fanCurrentTab) {
    case 'recommend': return fanRecommendCard(item, delay);
    case 'hot': return fanHotRow(item, delay);
    case 'roundtable': return fanRoundCard(item, delay);
    case 'yanxuan': return fanYanxuanRow(item, delay);
    case 'category': return fanCategoryCard(item, delay);
    default: return '';
  }
}

function fanCoverDecoHTML() {
  return `<svg class="fan-ex-card__cover-deco" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>
    <circle cx="50" cy="50" r="18" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.5" stroke-dasharray="3 6"/>
    <circle cx="78" cy="28" r="9" fill="rgba(255,255,255,.28)"/>
    <circle cx="26" cy="72" r="5" fill="rgba(255,255,255,.22)"/>
  </svg>`;
}

/* 推荐：双列网格卡片 */
function fanRecommendCard(item, delay) {
  return `
  <article class="fan-card fan-card--hover fan-ex-card" style="animation-delay:${delay}ms" data-goto="question.html?id=${item.id}" role="link" tabindex="0">
    <div class="fan-ex-card__cover" style="background:${fanCovers[item.cover % fanCovers.length]}">
      ${fanCoverDecoHTML()}
      <span class="fan-ex-card__type">${fanEscapeHtml(item.type)}</span>
    </div>
    <div class="fan-ex-card__body">
      <h3 class="fan-ex-card__title">${fanEscapeHtml(item.title)}</h3>
      <p class="fan-ex-card__desc">${fanEscapeHtml(item.desc)}</p>
      <div class="fan-ex-card__foot">
        <span class="fan-ex-card__author">${fanAvatar(item.author.name, item.author.seed, 20)}${fanEscapeHtml(item.author.name)}</span>
        <span class="fan-ex-card__likes">${fanSvgOf('heart')}${fanFormatNumber(item.likes)}</span>
      </div>
    </div>
  </article>`;
}

/* 热榜：排名行（前三名渐变数字） */
const fanTrendIcon = { up: 'trendingUp', down: 'trendingDown', same: 'minus' };

function fanHotRow(item, delay) {
  const trend = fanTrendIcon[item.trend] || 'minus';
  return `
  <article class="fan-ex-hot" style="animation-delay:${delay}ms" data-goto="question.html?id=${item.rank}" role="link" tabindex="0">
    <span class="fan-ex-hot__rank${item.rank <= 3 ? ' is-top' : ''}">${item.rank}</span>
    <div class="fan-ex-hot__body">
      <h3 class="fan-ex-hot__title">${fanEscapeHtml(item.title)}</h3>
      <p class="fan-ex-hot__excerpt">${fanEscapeHtml(item.excerpt)}</p>
      <span class="fan-ex-hot__heat ${item.trend === 'up' ? 'is-up' : item.trend === 'down' ? 'is-down' : ''}">
        ${fanSvgOf(trend)}${fanFormatNumber(item.heat)} 热度</span>
    </div>
  </article>`;
}

/* 圆桌：渐变图标 + 主持人头像组 */
function fanRoundCard(item, delay) {
  return `
  <article class="fan-card fan-card--hover fan-ex-round" style="animation-delay:${delay}ms;--theme:${fanCovers[item.theme % fanCovers.length]}" data-goto="question.html?id=${item.id}" role="link" tabindex="0">
    <div class="fan-ex-round__head">
      <span class="fan-ex-round__icon">${fanSvgOf('diamond')}</span>
      <h3 class="fan-ex-round__title">${fanEscapeHtml(item.title)}</h3>
    </div>
    <p class="fan-ex-round__desc">${fanEscapeHtml(item.desc)}</p>
    <div class="fan-ex-round__foot">
      <span class="fan-ex-round__hosts">
        ${item.hosts.map((h) => fanAvatar(h.name, h.seed, 22)).join('')}
        ${fanEscapeHtml(item.hosts.map((h) => h.name).join('、'))}
      </span>
      <span class="fan-ex-round__meta">${fanFormatNumber(item.answers)} 回答 · ${fanFormatNumber(item.follows)} 关注</span>
    </div>
  </article>`;
}

/* 盐选：封面图标 + 价格标签 */
function fanYanxuanRow(item, delay) {
  const free = item.price === '免费';
  return `
  <article class="fan-card fan-ex-yx" style="animation-delay:${delay}ms">
    <div class="fan-ex-yx__cover" style="background:${fanCovers[item.cover % fanCovers.length]}">${fanSvgOf(item.type === '盐选课程' ? 'award' : 'book')}</div>
    <div class="fan-ex-yx__body">
      <span class="fan-tag fan-tag--warn">${fanEscapeHtml(item.type)}</span>
      <h3 class="fan-ex-yx__title">${fanEscapeHtml(item.title)}</h3>
      <p class="fan-ex-yx__desc">${fanEscapeHtml(item.author)} · ${fanEscapeHtml(item.desc)}</p>
    </div>
    <span class="fan-ex-yx__price${free ? ' is-free' : ''}">${fanEscapeHtml(item.price)}</span>
  </article>`;
}

/* 分类：彩色图标 + 关注按钮 */
function fanCategoryCard(item, delay) {
  const followed = fanFollowedCats.includes(item.id);
  return `
  <article class="fan-card fan-card--hover fan-ex-cat" style="animation-delay:${delay}ms">
    <div class="fan-ex-cat__icon" style="background:${item.color}1f;color:${item.color}">${fanSvgOf(item.icon)}</div>
    <h3 class="fan-ex-cat__name">${fanEscapeHtml(item.name)}</h3>
    <p class="fan-ex-cat__desc">${fanEscapeHtml(item.desc)}</p>
    <div class="fan-ex-cat__foot">
      <span class="fan-ex-cat__follows">${fanFormatNumber(item.follows)} 关注</span>
      <button type="button" class="fan-btn fan-btn--sm ${followed ? 'fan-btn--ghost' : 'fan-btn--soft'}" data-act="follow-cat" data-id="${item.id}">${followed ? '已关注' : '+ 关注'}</button>
    </div>
  </article>`;
}

/* ---------- 分类关注 / 清除过滤 ---------- */
main.addEventListener('click', (e) => {
  const followBtn = e.target.closest('[data-act="follow-cat"]');
  if (followBtn) {
    const id = followBtn.dataset.id;
    const followed = fanFollowedCats.includes(id);
    fanFollowedCats = followed ? fanFollowedCats.filter((x) => x !== id) : [...fanFollowedCats, id];
    fanStorage.set('fan_followed_cats', fanFollowedCats);
    followBtn.classList.toggle('fan-btn--soft', !followed);
    followBtn.classList.toggle('fan-btn--ghost', followed);
    followBtn.textContent = followed ? '已关注' : '+ 关注';
    fanShowToast(followed ? '已关注该分类' : '已取消关注', { type: followed ? 'success' : 'info' });
    return;
  }
  const clearBtn = e.target.closest('[data-clear-filter]');
  if (clearBtn) {
    document.getElementById('fanExploreFilter').value = '';
    fanRenderTabContent(false);
  }
});

/* ---------- 顶部轮播图渲染：渐变底 + SVG 装饰 + 无缝克隆 ---------- */
function fanCarouselHTML() {
  const slides = fanBanners.map((b, i) => `
    <div class="fan-carousel__slide" style="background:${b.bg}" role="group" aria-label="轮播图第 ${i + 1} 张">
      ${b.deco}
      <span class="fan-carousel__chip">${b.chip}</span>
      <h2 class="fan-carousel__title">${b.title}</h2>
      <p class="fan-carousel__sub">${b.sub}</p>
    </div>`).join('');
  const clone = `
    <div class="fan-carousel__slide" style="background:${fanBanners[0].bg}" aria-hidden="true">
      ${fanBanners[0].deco}
      <span class="fan-carousel__chip">${fanBanners[0].chip}</span>
      <h2 class="fan-carousel__title">${fanBanners[0].title}</h2>
      <p class="fan-carousel__sub">${fanBanners[0].sub}</p>
    </div>`;
  const dots = fanBanners.map((_, i) => `
    <button type="button" class="fan-carousel__dot${i === 0 ? ' is-active' : ''}" data-dot="${i}" aria-label="切换到第 ${i + 1} 张"></button>`).join('');
  return `
    <div class="fan-carousel" aria-label="活动轮播图">
      <div class="fan-carousel__track">${slides}${clone}</div>
      <div class="fan-carousel__dots">${dots}</div>
    </div>`;
}

/* ---------- 顶部轮播交互：自动播放 + 手动滑动 ---------- */
function fanInitCarousel() {
  const carousel = main.querySelector('.fan-carousel');
  if (!carousel) return;
  const track = carousel.querySelector('.fan-carousel__track');
  const dots = Array.from(carousel.querySelectorAll('[data-dot]'));
  const realCount = fanBanners.length;
  let index = 0;
  let timer = null;
  let startX = 0;
  let startY = 0;
  let dragging = false;
  let moved = false;
  let offset = 0;

  const goTo = (i, animate = true) => {
    index = i;
    track.style.transition = animate ? '' : 'none';
    track.style.transform = `translateX(${-index * 100}%)`;
    dots.forEach((d, di) => d.classList.toggle('is-active', di === index % realCount));
  };
  const nextSlide = () => goTo(index + 1);
  const prevSlide = () => {
    if (index === 0) {
      // 从第 0 页瞬移到克隆页，再动画回到最后一页
      goTo(realCount, false);
      requestAnimationFrame(() => requestAnimationFrame(() => goTo(realCount - 1)));
    } else {
      goTo(index - 1);
    }
  };
  /* 到达克隆页后瞬移回真实第 0 页，实现无缝循环 */
  track.addEventListener('transitionend', () => {
    if (index === realCount) goTo(0, false);
  });

  const startAuto = () => {
    stopAuto();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(nextSlide, 4000);
  };
  const stopAuto = () => {
    if (timer) clearInterval(timer);
  };

  /* 触摸滑动 */
  const onTouchStart = (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    dragging = true;
    moved = false;
    stopAuto();
    track.style.transition = 'none';
  };
  const onTouchMove = (e) => {
    if (!dragging) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    if (!moved) {
      if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) return; // 纵向手势交还给页面滚动
      moved = true;
    }
    if (moved && e.cancelable) e.preventDefault();
    offset = dx;
    track.style.transform = `translateX(calc(${-index * 100}% + ${dx}px))`;
  };
  const onTouchEnd = () => {
    if (!dragging) return;
    dragging = false;
    track.style.transition = '';
    if (moved) {
      if (offset < -60) nextSlide();
      else if (offset > 60) prevSlide();
      else track.style.transform = `translateX(${-index * 100}%)`;
    }
    startAuto();
  };

  carousel.addEventListener('touchstart', onTouchStart, { passive: true });
  carousel.addEventListener('touchmove', onTouchMove, { passive: false });
  carousel.addEventListener('touchend', onTouchEnd);
  dots.forEach((d) => d.addEventListener('click', () => {
    goTo(Number(d.dataset.dot));
    startAuto();
  }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAuto();
    else startAuto();
  });
  startAuto();
}

/* ---------- 启动 ---------- */
fanInitCarousel();
fanLoadData();
