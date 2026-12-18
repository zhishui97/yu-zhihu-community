/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 首页（知乎暗色还原）
   搜索栏 / 频道 Tab / 推荐流 / 赞同·收藏·评论 / 下拉刷新 / 无限滚动
   ============================================================ */

import { fanFetchFeed, fanFetchChannels } from '../api.js';
import {
  fanInitPage,
  fanSvgOf,
  fanAvatar,
  fanMountDrawer,
  fanShowToast,
  fanRenderEmpty,
  fanRenderError,
  fanRenderLoading,
  fanRenderListEnd,
} from '../components.js';
import { fanStorage, fanFormatNumber, fanEscapeHtml, fanSleep, fanGetQueryParam } from '../utils.js';

/* ---------- 页面骨架：搜索栏 + 抽屉 ---------- */
const { main, header } = fanInitPage({
  navActive: 'index',
  headerCustom: `
    <div class="fan-home-bar">
      <button type="button" class="fan-zh-icon-btn" data-act="menu" aria-label="打开菜单">
        ${fanSvgOf('menu')}
      </button>
      <form class="fan-home-search" id="fanHomeSearch" role="search">
        <input class="fan-home-search__input" id="fanHomeSearchInput" type="search"
          value="不要跟豆包说私密的话题" placeholder="搜索感兴趣的内容" autocomplete="off" aria-label="搜索内容">
        <button type="submit" class="fan-home-search__btn">搜索</button>
      </form>
    </div>`,
});
main.classList.add('fan-main--flush');

/* ---------- 侧边抽屉 ---------- */
const fanToggleDrawer = fanMountDrawer();
header.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="menu"]')) fanToggleDrawer(true);
});

/* ---------- 搜索 ---------- */
const fanSearchForm = document.getElementById('fanHomeSearch');
const fanSearchInput = document.getElementById('fanHomeSearchInput');

/* 点击搜索栏（输入框或空白处）直接进入搜索页；点击右侧「搜索」仍按关键词提交 */
fanSearchForm.addEventListener('click', (e) => {
  if (e.target.closest('.fan-home-search__btn')) return;
  location.href = 'search.html';
});

fanSearchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = fanSearchInput.value.trim();
  if (!q) {
    fanShowToast('请输入搜索内容', { type: 'error' });
    fanSearchInput.focus();
    return;
  }
  fanStorage.set('fan_search_history', [q, ...fanStorage.get('fan_search_history', []).filter((x) => x !== q)].slice(0, 10));
  location.href = `search.html?q=${encodeURIComponent(q)}`;
});

/* ---------- 频道 Tab ---------- */
const fanChannels = ['关注', '推荐', '热榜', '故事', '知识'];
const fanQueryChannel = fanGetQueryParam('channel');
let fanCurrentChannel = fanChannels.includes(fanQueryChannel) ? fanQueryChannel : '推荐';

main.innerHTML = `
  <nav class="fan-home-tabs" id="fanHomeTabs" aria-label="频道">
    ${fanChannels.map((c) => `
      <button type="button" class="fan-zh-tab${c === fanCurrentChannel ? ' is-active' : ''}" data-channel="${c}">${c}</button>`).join('')}
    <span class="fan-home-tabs__divider" aria-hidden="true"></span>
    <button type="button" class="fan-home-tabs__tool" data-act="channels" aria-label="更多频道">${fanSvgOf('menu')}</button>
    <button type="button" class="fan-home-tabs__listen" data-act="listen">听</button>
  </nav>
  <div class="fan-refresh" id="fanRefresh" aria-hidden="true">
    <div class="fan-refresh__inner">
      <span class="fan-refresh__arrow">${fanSvgOf('arrowDown')}</span>
      <span data-refresh-text>下拉刷新</span>
    </div>
  </div>
  <section class="fan-feed" id="fanFeedList" aria-label="推荐内容"></section>
  <div id="fanFeedSentinel" aria-hidden="true"></div>
  <footer class="fan-home-footer" aria-label="页脚">
    <p class="fan-home-footer__brand">彧 · 有问题，就会有答案</p>
    <p class="fan-home-footer__owner">© 2026 高级网页设计 I 三级项目 · 24002120314 樊博</p>
  </footer>`;

const fanTabsEl = document.getElementById('fanHomeTabs');
fanTabsEl.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-channel]');
  if (tab) {
    const channel = tab.dataset.channel;
    if (channel === fanCurrentChannel) return;
    fanCurrentChannel = channel;
    fanTabsEl.querySelectorAll('[data-channel]').forEach((b) => b.classList.toggle('is-active', b === tab));
    fanRenderCurrentChannel();
    return;
  }
  if (e.target.closest('[data-act="channels"]')) {
    fanShowToast('频道管理：长按可拖动排序', { type: 'info' });
  } else if (e.target.closest('[data-act="listen"]')) {
    fanShowToast('「听」功能即将上线', { type: 'info' });
  }
});

/* ---------- 骨架屏 ---------- */
const fanSkeleton = `
  <article class="fan-feed-item fan-feed-skeleton" aria-hidden="true">
    <div class="fan-skeleton" style="width:44%;height:14px"></div>
    <div class="fan-skeleton" style="width:92%;height:24px;margin-top:14px"></div>
    <div class="fan-skeleton" style="width:64%;height:24px;margin-top:8px"></div>
    <div class="fan-skeleton" style="width:38%;height:16px;margin-top:18px"></div>
    <div class="fan-skeleton" style="width:100%;height:16px;margin-top:14px"></div>
    <div class="fan-skeleton" style="width:87%;height:16px;margin-top:8px"></div>
  </article>`;

/* ---------- 分页状态 ---------- */
const fanPageSize = 4;
let fanFeedItems = [];
let fanCurrentPage = 0;
let fanIsLoading = false;
let fanHasMore = true;
let fanIsRefreshing = false;

function fanUpvotedIds() { return fanStorage.get('fan_feed_upvoted', []); }
function fanCollectedIds() { return fanStorage.get('fan_feed_collected', []); }
function fanIsUpvoted(id) { return fanUpvotedIds().includes(id); }
function fanIsCollected(id) { return fanCollectedIds().includes(id); }

/* ---------- 单条信息流 ---------- */
function fanFeedHTML(item, index) {
  const upvoted = fanIsUpvoted(item.id);
  const collected = fanIsCollected(item.id);
  const images = item.images || [];
  const captions = item.imageCaptions || [];
  const fromLine = item.feedFrom
    ? `<p class="fan-feed-from">${fanSvgOf('sailboat', 'fan-icon')}${fanEscapeHtml(item.feedFrom)}</p>`
    : '';
  const authorAvatar = item.author.avatar
    ? `<img class="fan-feed-author__avatar fan-feed-author__avatar--img" src="${item.author.avatar}" alt="" width="26" height="26" loading="lazy">`
    : fanAvatar(item.author.name, item.author.seed, 26, 'fan-feed-author__avatar');
  const detailHref = item.answerDetail
    ? `answer.html?id=${encodeURIComponent(item.id)}`
    : `question.html?id=${encodeURIComponent(item.id)}`;
  return `
  <article class="fan-feed-item" style="animation-delay:${Math.min(index, 6) * 40}ms" data-id="${item.id}" data-goto="${detailHref}">
    ${fromLine}
    <h2 class="fan-feed-title" data-goto="${detailHref}" role="link" tabindex="0">${fanEscapeHtml(item.title)}</h2>
    <div class="fan-feed-author">
      ${authorAvatar}
      <span class="fan-feed-author__name">${fanEscapeHtml(item.author.name)}</span>
      ${item.author.verified ? `<span class="fan-feed-author__verified" aria-label="认证">${fanSvgOf('check')}</span>` : ''}
      ${item.author.followerText ? `<span class="fan-feed-author__follow">${fanEscapeHtml(item.author.followerText)}</span>` : ''}
    </div>
    <p class="fan-feed-excerpt">${fanEscapeHtml(item.excerpt)}</p>
    ${images.length ? `
      <div class="fan-feed-images fan-feed-images--${images.length}">
        ${images.map((src, i) => `
          <figure class="fan-feed-image-wrap">
            <img class="fan-feed-image" src="${src}" alt="回答配图 ${i + 1}" loading="lazy">
            ${captions[i] ? `<figcaption class="fan-feed-image__caption">${fanEscapeHtml(captions[i])}</figcaption>` : ''}
          </figure>`).join('')}
      </div>` : ''}
    <div class="fan-feed-actions">
      <button type="button" class="fan-feed-action${upvoted ? ' is-active' : ''}" data-act="upvote" data-id="${item.id}" aria-pressed="${upvoted}">
        ${fanSvgOf('upTriangle', 'fan-icon')}<span data-count>${fanFormatNumber(item.upvotes + (upvoted ? 1 : 0))}</span>
      </button>
      <button type="button" class="fan-feed-action${collected ? ' is-collected' : ''}" data-act="collect" data-id="${item.id}" aria-pressed="${collected}">
        ${fanSvgOf('star', 'fan-icon')}<span data-count>${fanFormatNumber(item.collects + (collected ? 1 : 0))}</span>
      </button>
      <button type="button" class="fan-feed-action" data-act="comment" aria-label="评论">
        ${fanSvgOf('comment', 'fan-icon')}<span>${fanFormatNumber(item.comments)}</span>
      </button>
      <button type="button" class="fan-feed-action fan-feed-action--close" data-act="dismiss" aria-label="不感兴趣">
        ${fanSvgOf('close', 'fan-icon')}
      </button>
    </div>
    ${item.discuss ? `
      <button type="button" class="fan-feed-discuss" data-goto="${detailHref}">
        ${fanSvgOf('fire')}
        <span class="fan-feed-discuss__text">${fanEscapeHtml(item.discuss.text)}</span>
        <span class="fan-feed-discuss__count">${fanEscapeHtml(item.discuss.count)}</span>
        ${fanSvgOf('chevronRight', 'fan-feed-discuss__arrow')}
      </button>` : ''}
  </article>`;
}

/* ============================================================
   一、热榜频道
   ============================================================ */
function fanHotHTML(hot) {
  const topics = `
    <div class="fan-hot-topics">
      ${hot.topics.map((t) => `
        <button type="button" class="fan-hot-topic" data-act="hot-topic" data-tag="${fanEscapeHtml(t.tag)}">
          <span class="fan-hot-topic__tag">${fanEscapeHtml(t.tag)}</span>
          <span class="fan-hot-topic__meta">
            <span class="fan-hot-topic__avatars">${t.avatars.map((a) => fanAvatar(a.name, a.seed, 18, 'fan-hot-topic__avatar')).join('')}</span>
            <span>${fanEscapeHtml(t.heat)}</span>
          </span>
        </button>`).join('')}
    </div>`;
  const items = hot.list.map((item) => `
    <article class="fan-hot-item" data-goto="question.html?id=${encodeURIComponent(item.id)}" role="link" tabindex="0">
      <div class="fan-hot-rank">
        <span class="fan-hot-rank__num fan-hot-rank__num--${item.rank}">${item.rank}</span>
        ${item.badge ? `<span class="fan-hot-rank__badge">${fanEscapeHtml(item.badge)}</span>` : ''}
      </div>
      <div class="fan-hot-body">
        <h3 class="fan-hot-title">${fanEscapeHtml(item.title)}</h3>
        <p class="fan-hot-heat">${fanEscapeHtml(item.heat)}${item.tag ? `<span class="fan-hot-tag">${fanEscapeHtml(item.tag)}</span>` : ''}</p>
        <div class="fan-hot-discuss">
          ${fanSvgOf('fire')}
          <span class="fan-hot-discuss__text">${fanEscapeHtml(item.discussText)}</span>
          <span class="fan-hot-discuss__count">${fanEscapeHtml(item.discussCount)}</span>
          ${fanSvgOf('chevronRight')}
        </div>
      </div>
      ${item.image ? `<img class="fan-hot-thumb" src="${item.image}" alt="" loading="lazy">` : ''}
    </article>`).join('');
  return `
    ${topics}
    <div class="fan-hot-section">
      <span class="fan-hot-section__badge">${fanEscapeHtml(hot.section.badge)}</span>
      <span class="fan-hot-section__title">${fanEscapeHtml(hot.section.title)}</span>
    </div>
    <div class="fan-hot-list">${items}</div>`;
}

/* ============================================================
   二、故事频道
   ============================================================ */
function fanStoryHTML(story) {
  const banner = `
    <button type="button" class="fan-story-banner" data-act="story-member">
      <span class="fan-story-banner__main">
        <b>${fanEscapeHtml(story.membership.title)}</b>
        <i>${fanEscapeHtml(story.membership.sub)}${fanSvgOf('chevronRight', 'fan-story-banner__arrow')}</i>
      </span>
      <span class="fan-story-banner__cta">${fanEscapeHtml(story.membership.cta)}
        <span class="fan-story-banner__cta-icon">${fanSvgOf('arrowRight')}</span>
      </span>
    </button>`;
  const tools = `
    <div class="fan-story-tools">
      ${story.entries.map((e) => `
        <button type="button" class="fan-story-tool" data-act="story-tool" data-label="${fanEscapeHtml(e.label)}">
          <span class="fan-story-tool__icon">${fanSvgOf(e.icon)}</span><span>${fanEscapeHtml(e.label)}</span>
        </button>`).join('')}
    </div>`;
  const tabs = story.rankingTabs.map((t, i) => `
    <button type="button" class="fan-channel-ranktab${i === 0 ? ' is-active' : ''}" data-rank-tab>${fanEscapeHtml(t)}</button>`).join('');
  const rows = story.ranking.map((item) => `
    <div class="fan-story-row">
      <img class="fan-story-cover" src="${item.cover}" alt="" loading="lazy">
      <div class="fan-story-info">
        <p class="fan-story-titleline">
          <span class="fan-channel-rank fan-channel-rank--${item.rank}">${item.rank}</span>
          <span class="fan-story-title">${fanEscapeHtml(item.title)}</span>
        </p>
        <p class="fan-story-likes">${fanEscapeHtml(item.likes)}</p>
        <p class="fan-story-tags">${fanEscapeHtml(item.tags)}</p>
      </div>
      <div class="fan-story-side">
        <img class="fan-story-side__cover" src="${item.sideCover}" alt="" loading="lazy">
        <span class="fan-story-side__rank">${item.sideRank}</span>
      </div>
    </div>`).join('');
  const daily = `
    <section class="fan-story-daily">
      <div class="fan-story-daily__head">
        <h2 class="fan-channel-section-title">${fanEscapeHtml(story.daily.title)}</h2>
        <button type="button" class="fan-story-daily__action" data-act="daily-refresh">${fanEscapeHtml(story.daily.action)}${fanSvgOf('refresh')}</button>
      </div>
      <div class="fan-story-daily__row">
        ${story.daily.items.map((it) => `<img class="fan-story-daily__cover" src="${it.image}" alt="${fanEscapeHtml(it.title)}" loading="lazy">`).join('')}
      </div>
    </section>`;
  return `
    ${banner}
    ${tools}
    <section class="fan-channel-card">
      <div class="fan-channel-ranktabs">${tabs}</div>
      <div class="fan-story-rows">${rows}</div>
    </section>
    ${daily}`;
}

/* ============================================================
   三、知识频道
   ============================================================ */
function fanKnowledgeHTML(knowledge) {
  const tools = `
    <div class="fan-know-tools">
      ${knowledge.entries.map((e) => `
        <button type="button" class="fan-know-tool" data-act="know-tool" data-label="${fanEscapeHtml(e.label)}">
          <span class="fan-know-tool__icon">${fanSvgOf(e.icon)}</span><span>${fanEscapeHtml(e.label)}</span>
        </button>`).join('')}
    </div>`;
  const tabs = knowledge.rankingTabs.map((t, i) => `
    <button type="button" class="fan-channel-ranktab${i === 0 ? ' is-active' : ''}" data-rank-tab>${fanEscapeHtml(t)}</button>`).join('');
  const rows = knowledge.ranking.map((item) => `
    <div class="fan-know-row">
      <img class="fan-know-cover" src="${item.cover}" alt="" loading="lazy">
      <div class="fan-know-info">
        <p class="fan-know-titleline">
          <span class="fan-channel-rank fan-channel-rank--${item.rank}">${item.rank}</span>
          <span class="fan-know-title">${fanEscapeHtml(item.title)}</span>
        </p>
        <p class="fan-know-rating">评分 ${fanEscapeHtml(item.rating)} · ${fanEscapeHtml(item.category)}</p>
      </div>
      <div class="fan-know-side">
        <img class="fan-know-side__cover" src="${item.sideCover}" alt="" loading="lazy">
        <span class="fan-know-side__rank">${item.sideRank}</span>
      </div>
    </div>`).join('');
  const books = knowledge.booklist.items.map((it) => `
    <article class="fan-know-book fan-know-book--${it.tone}">
      <h3 class="fan-know-book__title">${fanEscapeHtml(it.title)}</h3>
      <p class="fan-know-book__count">${fanEscapeHtml(it.count)}</p>
      <img class="fan-know-book__cover" src="${it.cover}" alt="" loading="lazy">
    </article>`).join('');
  return `
    ${tools}
    <section class="fan-channel-card">
      <div class="fan-channel-ranktabs">${tabs}</div>
      <div class="fan-know-rows">${rows}</div>
    </section>
    <section class="fan-know-booklist">
      <div class="fan-know-booklist__head">
        <h2 class="fan-channel-section-title">${fanEscapeHtml(knowledge.booklist.title)}</h2>
        <button type="button" class="fan-know-booklist__action" data-act="know-more">${fanEscapeHtml(knowledge.booklist.action)}${fanSvgOf('chevronRight')}</button>
      </div>
      <div class="fan-know-booklist__row">${books}</div>
    </section>`;
}

/* ============================================================
   四、频道切换 / 数据加载
   ============================================================ */
let fanChannelData = null;
let fanChannelPromise = null;

function fanSetChannelMode(on) {
  const listEl = document.getElementById('fanFeedList');
  listEl.className = on ? 'fan-feed fan-feed--channel' : 'fan-feed';
  return listEl;
}

async function fanEnsureChannels() {
  if (fanChannelData) return fanChannelData;
  if (!fanChannelPromise) {
    fanChannelPromise = fanFetchChannels()
      .then((data) => { fanChannelData = data; return data; })
      .finally(() => { fanChannelPromise = null; });
  }
  return fanChannelPromise;
}

async function fanRenderChannelView(channel) {
  const listEl = fanSetChannelMode(true);
  if (!fanChannelData) {
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderLoading('正在加载频道…'));
    try {
      await fanEnsureChannels();
    } catch (err) {
      if (fanCurrentChannel !== channel) return;
      listEl.innerHTML = '';
      listEl.appendChild(fanRenderError(err.message, fanRenderCurrentChannel));
      return;
    }
  }
  if (fanCurrentChannel !== channel) return;
  if (channel === '热榜') listEl.innerHTML = fanHotHTML(fanChannelData.hot);
  else if (channel === '故事') listEl.innerHTML = fanStoryHTML(fanChannelData.story);
  else if (channel === '知识') listEl.innerHTML = fanKnowledgeHTML(fanChannelData.knowledge);
}

function fanRenderCurrentChannel() {
  const listEl = document.getElementById('fanFeedList');
  if (fanCurrentChannel === '推荐') {
    listEl.className = 'fan-feed';
    if (!fanFeedItems.length) {
      fanLoadFirstPage();
      return;
    }
    fanCurrentPage = 0;
    fanHasMore = fanFeedItems.length > fanPageSize;
    fanRenderPage(0, false, fanFeedItems);
    if (!fanHasMore) listEl.appendChild(fanRenderListEnd('已经到底啦 · 彧'));
    return;
  }
  if (fanCurrentChannel === '关注') {
    fanSetChannelMode(true);
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderEmpty({
      title: '关注的人还没有新动态',
      desc: '去推荐里逛逛，遇到喜欢的人记得关注',
      actionHTML: '<button type="button" class="fan-btn fan-btn--soft" data-channel-jump="推荐">去看看推荐</button>',
    }));
    return;
  }
  fanRenderChannelView(fanCurrentChannel);
}

/* ---------- 分页渲染 ---------- */
function fanRenderPage(pageIndex, append, source = fanFeedItems) {
  const listEl = document.getElementById('fanFeedList');
  const start = pageIndex * fanPageSize;
  const items = source.slice(start, start + fanPageSize);
  const html = items.map((item, i) => fanFeedHTML(item, start + i)).join('');
  if (append) listEl.insertAdjacentHTML('beforeend', html);
  else listEl.innerHTML = html;
}

/* ---------- 数据加载 ---------- */
async function fanLoadFirstPage({ force = false } = {}) {
  const listEl = document.getElementById('fanFeedList');
  listEl.className = 'fan-feed';
  listEl.innerHTML = fanSkeleton.repeat(3);
  try {
    const data = await fanFetchFeed({ force });
    fanFeedItems = data.list || [];
    fanCurrentPage = 0;
    fanHasMore = fanFeedItems.length > fanPageSize;
    fanRenderCurrentChannel();
  } catch (err) {
    listEl.innerHTML = '';
    listEl.appendChild(fanRenderError(err.message, () => fanLoadFirstPage({ force })));
  }
}

/* ---------- 无限滚动 ---------- */
async function fanLoadMore() {
  if (fanIsLoading || !fanHasMore || fanIsRefreshing || fanCurrentChannel !== '推荐') return;
  fanIsLoading = true;
  const listEl = document.getElementById('fanFeedList');
  const loading = fanRenderLoading('正在加载更多…');
  listEl.appendChild(loading);
  await fanSleep(500);
  if (fanCurrentChannel !== '推荐') {
    loading.remove();
    fanIsLoading = false;
    return;
  }
  fanCurrentPage += 1;
  fanRenderPage(fanCurrentPage, true, fanFeedItems);
  fanHasMore = (fanCurrentPage + 1) * fanPageSize < fanFeedItems.length;
  loading.remove();
  if (!fanHasMore) listEl.appendChild(fanRenderListEnd('已经到底啦 · 彧'));
  fanIsLoading = false;
}

function fanInitInfiniteScroll() {
  const sentinel = document.getElementById('fanFeedSentinel');
  if (!sentinel) return;
  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) fanLoadMore();
  }, { rootMargin: '220px 0px' });
  io.observe(sentinel);
}

/* ---------- 下拉刷新 ---------- */
function fanInitPullRefresh() {
  const refreshEl = document.getElementById('fanRefresh');
  if (!refreshEl) return;
  const textEl = refreshEl.querySelector('[data-refresh-text]');
  let startY = 0;
  let pulling = false;
  let distance = 0;

  document.addEventListener('touchstart', (e) => {
    if (window.scrollY <= 0 && !fanIsRefreshing) {
      startY = e.touches[0].clientY;
      pulling = true;
    }
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!pulling || fanIsRefreshing) return;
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

  async function refreshCurrent() {
    if (fanCurrentChannel === '推荐') {
      await fanLoadFirstPage({ force: true });
      return;
    }
    if (fanCurrentChannel === '关注') {
      fanRenderCurrentChannel();
      return;
    }
    fanChannelData = null;
    fanChannelPromise = null;
    await fanRenderChannelView(fanCurrentChannel);
  }

  function doRefresh() {
    fanIsRefreshing = true;
    refreshEl.style.transform = 'translateY(56px)';
    refreshEl.classList.add('is-refreshing');
    refreshEl.classList.remove('is-pulling');
    textEl.textContent = '正在刷新…';
    refreshCurrent().then(() => {
      textEl.textContent = '刷新成功';
      fanShowToast('已为你更新内容', { type: 'success' });
      setTimeout(() => {
        fanIsRefreshing = false;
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

/* ---------- 交互 ---------- */
main.addEventListener('click', (e) => {
  const jump = e.target.closest('[data-channel-jump]');
  if (jump) {
    const btn = fanTabsEl.querySelector(`[data-channel="${jump.dataset.channelJump}"]`);
    if (btn) btn.click();
    return;
  }

  const rankTab = e.target.closest('[data-rank-tab]');
  if (rankTab) {
    rankTab.closest('.fan-channel-ranktabs').querySelectorAll('[data-rank-tab]').forEach((b) => {
      b.classList.toggle('is-active', b === rankTab);
    });
    fanShowToast(`已切换到「${rankTab.textContent.trim()}」`, { type: 'info' });
    return;
  }

  const hotTopic = e.target.closest('[data-act="hot-topic"]');
  if (hotTopic) {
    fanShowToast(`热搜话题：${hotTopic.dataset.tag}`, { type: 'info' });
    return;
  }

  if (e.target.closest('[data-act="story-member"]')) {
    fanShowToast('盐选会员即将上线', { type: 'info' });
    return;
  }

  const channelTool = e.target.closest('[data-act="story-tool"], [data-act="know-tool"]');
  if (channelTool) {
    fanShowToast(`${channelTool.dataset.label}功能即将上线`, { type: 'info' });
    return;
  }

  if (e.target.closest('[data-act="daily-refresh"]')) {
    const items = fanChannelData && fanChannelData.story && fanChannelData.story.daily.items;
    if (items && items.length > 1) items.push(items.shift());
    fanRenderCurrentChannel();
    return;
  }

  if (e.target.closest('[data-act="know-more"]')) {
    fanShowToast('更多书单即将上线', { type: 'info' });
    return;
  }

  const btn = e.target.closest('.fan-feed-action');
  if (!btn) return;
  const act = btn.dataset.act;
  const id = btn.dataset.id;
  const card = btn.closest('[data-id]');
  if (act === 'upvote') {
    const list = fanUpvotedIds();
    const active = list.includes(id);
    fanStorage.set('fan_feed_upvoted', active ? list.filter((x) => x !== id) : [...list, id]);
    btn.classList.toggle('is-active', !active);
    btn.setAttribute('aria-pressed', String(!active));
    const item = fanFeedItems.find((x) => x.id === id);
    const countEl = btn.querySelector('[data-count]');
    if (item && countEl) countEl.textContent = fanFormatNumber(item.upvotes + (active ? 0 : 1));
    fanShowToast(active ? '已取消赞同' : '感谢你的赞同', { type: active ? 'info' : 'success' });
  } else if (act === 'collect') {
    const list = fanCollectedIds();
    const active = list.includes(id);
    fanStorage.set('fan_feed_collected', active ? list.filter((x) => x !== id) : [...list, id]);
    btn.classList.toggle('is-collected', !active);
    btn.setAttribute('aria-pressed', String(!active));
    const item = fanFeedItems.find((x) => x.id === id);
    const countEl = btn.querySelector('[data-count]');
    if (item && countEl) countEl.textContent = fanFormatNumber(item.collects + (active ? 0 : 1));
    fanShowToast(active ? '已取消收藏' : '已收藏', { type: active ? 'info' : 'success' });
  } else if (act === 'comment') {
    const item = fanFeedItems.find((x) => x.id === id);
    const base = item && item.answerDetail ? 'answer.html' : 'question.html';
    location.href = `${base}?id=${encodeURIComponent(id)}`;
  } else if (act === 'dismiss') {
    card.style.transition = 'opacity .25s, transform .25s';
    card.style.opacity = '0';
    card.style.transform = 'translateX(24px)';
    setTimeout(() => {
      card.remove();
      fanShowToast('将减少类似内容推荐', { type: 'info' });
    }, 240);
  }
});

/* ---------- 启动 ---------- */
fanInitPullRefresh();
fanInitInfiniteScroll();
fanLoadFirstPage();
