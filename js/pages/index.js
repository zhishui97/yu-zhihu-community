/* ============================================================
   彧（yù）· 首页
   搜索入口 / 推荐流卡片 / 点赞动画 / 下拉刷新 / 骨架屏
   ============================================================ */

import { fetchFeed } from '../api.js';
import {
  initPage,
  svgOf,
  fanAvatar,
  bindLike,
  bindShare,
  showToast,
  renderError,
  renderLoading,
  renderListEnd,
} from '../components.js';
import { storage, formatNumber, escapeHtml, getTheme, sleep } from '../utils.js';

/* ---------- 页面骨架：自定义头部（品牌 + 搜索 + 主题切换） ---------- */
const { main } = initPage({
  navActive: 'index',
  headerCustom: `
    <div class="fan-header__inner">
      <a class="fan-brand" href="index.html" aria-label="彧 首页">
        <img class="fan-brand__logo" src="images/icons/logo.svg" alt="" width="30" height="30">
        <span class="fan-brand__name">彧</span>
      </a>
      <button type="button" class="fan-search-entry" data-goto="search.html" aria-label="搜索内容，前往搜索页">
        ${svgOf('search', 'fan-search-entry__icon')}
        <span>搜索感兴趣的内容…</span>
      </button>
      <button type="button" class="fan-icon-btn" data-goto="explore.html" aria-label="前往发现页">
        ${svgOf('compass')}
      </button>
      <button type="button" class="fan-icon-btn" data-toggle-theme aria-label="切换夜间模式">
        ${svgOf(getTheme() === 'dark' ? 'sun' : 'moon')}
      </button>
    </div>`,
});

/* ---------- 骨架屏卡片 ---------- */
const SKELETON_CARD = `
  <article class="fan-card fan-feed-card fan-feed-skeleton" aria-hidden="true">
    <div class="fan-skeleton" style="width:72%;height:18px"></div>
    <div class="fan-skeleton" style="width:100%;height:13px;margin-top:12px"></div>
    <div class="fan-skeleton" style="width:92%;height:13px;margin-top:8px"></div>
    <div class="fan-skeleton" style="width:55%;height:13px;margin-top:8px"></div>
    <div class="fan-feed-card__foot" style="margin-top:16px">
      <div class="fan-skeleton fan-skeleton--circle" style="width:28px;height:28px"></div>
      <div class="fan-skeleton" style="width:90px;height:12px"></div>
      <div class="fan-skeleton" style="width:110px;height:12px;margin-left:auto"></div>
    </div>
  </article>`;

/* ---------- 分页状态 ---------- */
const PAGE_SIZE = 5;
let feedItems = [];
let currentPage = 0;
let isLoading = false;
let hasMore = true;
let isRefreshing = false;

/* ---------- 页面结构 ---------- */
main.innerHTML = `
  <div class="fan-refresh" id="fanRefresh" aria-hidden="true">
    <div class="fan-refresh__inner">
      <span class="fan-refresh__arrow">${svgOf('arrowDown')}</span>
      <span data-refresh-text>下拉刷新</span>
    </div>
  </div>
  <section class="fan-feed" id="feedList" aria-label="推荐内容"></section>
  <div id="feedSentinel" aria-hidden="true"></div>`;

/* ---------- 推荐流卡片 ---------- */
function isLiked(id) {
  return storage.get('fan_liked', []).includes(id);
}

function feedCardHTML(item, i) {
  const liked = isLiked(item.id);
  return `
  <article class="fan-card fan-card--hover fan-feed-card" style="animation-delay:${i * 45}ms" data-id="${item.id}">
    ${item.hot ? `<span class="fan-tag fan-tag--hot fan-feed-card__hot">${svgOf('fire')} 热</span>` : ''}
    <h2 class="fan-feed-card__title" data-goto="question.html?id=${item.id}" role="link" tabindex="0">${escapeHtml(item.title)}</h2>
    <p class="fan-feed-card__excerpt">${escapeHtml(item.excerpt)}</p>
    <div class="fan-feed-card__tags">${item.tags.map((t) => `<span class="fan-tag"># ${escapeHtml(t)}</span>`).join('')}</div>
    <div class="fan-feed-card__foot">
      <div class="fan-feed-card__author">
        ${fanAvatar(item.author.name, item.avatarSeed, 28)}
        <div>
          <p class="fan-feed-card__author-name">${escapeHtml(item.author.name)}</p>
          <p class="fan-feed-card__author-bio">${escapeHtml(item.author.bio || '')}</p>
        </div>
      </div>
      <div class="fan-acts">
        <button type="button" class="fan-act${liked ? ' is-liked' : ''}" data-act="like" data-liked="${liked ? 1 : 0}" data-count="${item.likes}" aria-pressed="${liked}" aria-label="点赞">
          <span class="fan-act__icon" data-like-icon>${svgOf(liked ? 'heartFill' : 'heart')}</span>
          <span class="fan-act__count" data-like-count>${formatNumber(item.likes)}</span>
        </button>
        <button type="button" class="fan-act" data-goto="question.html?id=${item.id}" aria-label="评论 ${item.comments} 条">
          <span class="fan-act__icon">${svgOf('comment')}</span>
          <span>${formatNumber(item.comments)}</span>
        </button>
        <button type="button" class="fan-act" data-act="share" aria-label="分享">${svgOf('share', 'fan-act__icon')}</button>
      </div>
    </div>
  </article>`;
}

/* ---------- 数据加载：首页分页 ---------- */
async function loadFirstPage({ force = false } = {}) {
  const listEl = document.getElementById('feedList');
  if (!force) listEl.innerHTML = SKELETON_CARD.repeat(4);
  try {
    const data = await fetchFeed({ force });
    feedItems = data.list || [];
    currentPage = 0;
    hasMore = feedItems.length > PAGE_SIZE;
    renderPage(0, false);
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(renderError(err.message, () => loadFirstPage()));
  }
}

function renderPage(pageIndex, append) {
  const listEl = document.getElementById('feedList');
  const start = pageIndex * PAGE_SIZE;
  const items = feedItems.slice(start, start + PAGE_SIZE);
  const html = items.map((item, i) => feedCardHTML(item, start + i)).join('');
  if (append) listEl.insertAdjacentHTML('beforeend', html);
  else listEl.innerHTML = html;
}

/* ---------- 无限滚动加载更多 ---------- */
async function loadMore() {
  if (isLoading || !hasMore || isRefreshing) return;
  isLoading = true;
  const listEl = document.getElementById('feedList');
  listEl.appendChild(renderLoading('正在加载更多…'));
  await sleep(600);
  currentPage += 1;
  renderPage(currentPage, true);
  hasMore = (currentPage + 1) * PAGE_SIZE < feedItems.length;
  listEl.querySelector('.fan-loading')?.remove();
  if (!hasMore) listEl.appendChild(renderListEnd('已经到底啦 · 彧'));
  isLoading = false;
}

function initInfiniteScroll() {
  const sentinel = document.getElementById('feedSentinel');
  if (!sentinel) return;
  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) loadMore();
  }, { rootMargin: '200px 0px' });
  io.observe(sentinel);
}

/* ---------- 下拉刷新 ---------- */
function initPullRefresh() {
  const refreshEl = document.getElementById('fanRefresh');
  if (!refreshEl) return;
  const textEl = refreshEl.querySelector('[data-refresh-text]');
  let startY = 0;
  let pulling = false;
  let distance = 0;

  document.addEventListener('touchstart', (e) => {
    if (window.scrollY <= 0 && !isRefreshing) {
      startY = e.touches[0].clientY;
      pulling = true;
    }
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!pulling || isRefreshing) return;
    const dy = e.touches[0].clientY - startY;
    if (dy > 0 && window.scrollY <= 0) {
      distance = Math.min(dy * 0.45, 90);
      refreshEl.style.transform = `translateY(${distance}px)`;
      refreshEl.classList.toggle('is-pulling', distance > 56);
      textEl.textContent = distance > 56 ? '释放立即刷新' : '下拉刷新';
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('touchend', () => {
    if (!pulling) return;
    pulling = false;
    if (distance > 56) doRefresh();
    else resetRefresh();
  });

  function doRefresh() {
    isRefreshing = true;
    refreshEl.style.transform = 'translateY(56px)';
    refreshEl.classList.add('is-refreshing');
    refreshEl.classList.remove('is-pulling');
    textEl.textContent = '正在刷新…';
    loadFirstPage({ force: true }).then(() => {
      textEl.textContent = '刷新成功';
      showToast('已为你更新推荐内容', { type: 'success' });
      setTimeout(() => {
        isRefreshing = false;
        refreshEl.classList.remove('is-refreshing');
        resetRefresh();
      }, 700);
    });
  }

  function resetRefresh() {
    distance = 0;
    refreshEl.style.transform = '';
    refreshEl.classList.remove('is-pulling');
    textEl.textContent = '下拉刷新';
  }
}

/* ---------- 交互绑定 ---------- */
bindLike(main, (liked, btn) => {
  const id = btn.closest('[data-id]')?.dataset.id;
  if (!id) return;
  const likedList = storage.get('fan_liked', []);
  storage.set('fan_liked', liked ? [...likedList, id] : likedList.filter((x) => x !== id));
  showToast(liked ? '感谢你的赞同' : '已取消赞同', { type: liked ? 'success' : 'info' });
});
bindShare(main);

/* ---------- 启动 ---------- */
initPullRefresh();
initInfiniteScroll();
loadFirstPage();
