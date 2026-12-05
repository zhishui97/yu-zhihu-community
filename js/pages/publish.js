/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 发布页（知乎暗色还原）
   全屏编辑器 / 发布到圈子 / 图片·文字转图 / 工具栏 /
   标记地点·发起投票·更多设置 / 底部三入口 / 草稿与 AI 润色
   ============================================================ */

import { initPage, svgOf, showModal, showToast } from '../components.js';
import { storage, escapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main, header } = initPage({
  nav: false,
  headerCustom: `
    <div class="fan-pub-top">
      <button type="button" class="fan-zh-icon-btn" data-act="close" aria-label="关闭">
        ${svgOf('close')}
      </button>
      <button type="button" class="fan-pub-draft" data-act="draft">
        ${svgOf('doc')}<span>草稿</span>
      </button>
    </div>`,
});
main.classList.add('fan-main--flush');

/* ---------- 内容 ---------- */
const CIRCLES = ['发布到圈子', '前端开发圈子', '校园生活圈子', '知识分享圈子'];
let circleIndex = 0;
let hasMedia = false;

main.innerHTML = `
  <div class="fan-pub-compose">
    <button type="button" class="fan-pub-circle" data-act="circle">
      ${svgOf('target')}<span data-circle-text>发布到圈子</span>${svgOf('chevronDown')}
    </button>

    <label class="fan-pub-label" for="pubTitle">标题</label>
    <input id="pubTitle" class="fan-pub-title" type="text" maxlength="60"
      placeholder="用 1 图分享你的鲜活生活..." autocomplete="off">
    <textarea id="pubBody" class="fan-pub-body" maxlength="2000" aria-label="正文"></textarea>

    <div class="fan-pub-media" id="pubMedia">
      <button type="button" class="fan-pub-media__tile" data-act="add-media">
        ${svgOf('plus')}<span>图片/视频</span>
      </button>
      <button type="button" class="fan-pub-media__tile fan-pub-media__tile--ai" data-act="text-image">
        ${svgOf('image')}<span>文字转图</span>
      </button>
    </div>

    <div class="fan-pub-toolbar">
      <button type="button" class="fan-pub-tool" data-act="voice" aria-label="语音">${svgOf('mic')}</button>
      <button type="button" class="fan-pub-tool" data-act="add-media" aria-label="图片">${svgOf('image')}</button>
      <button type="button" class="fan-pub-tool" data-act="hash" aria-label="话题">${svgOf('hash')}</button>
      <button type="button" class="fan-pub-tool" data-act="emoji" aria-label="表情">${svgOf('smile')}</button>
      <button type="button" class="fan-pub-tool" data-act="mention" aria-label="提及">${svgOf('at')}</button>
      <button type="button" class="fan-pub-tool" data-act="more" aria-label="更多">${svgOf('more')}</button>
      <span class="fan-pub-toolbar__divider" aria-hidden="true"></span>
      <button type="button" class="fan-pub-tool fan-pub-tool--magic" data-act="polish" aria-label="AI 润色">${svgOf('magic')}</button>
    </div>

    <div class="fan-pub-hr"></div>

    <div class="fan-pub-rows">
      <button type="button" class="fan-pub-row" data-act="location">
        <span class="fan-pub-row__icon">${svgOf('location')}</span>
        <span class="fan-pub-row__text" data-location-text>标记地点</span>
        ${svgOf('chevronRight', 'fan-pub-row__arrow')}
      </button>
      <button type="button" class="fan-pub-row" data-act="poll">
        <span class="fan-pub-row__icon">${svgOf('poll')}</span>
        <span class="fan-pub-row__text">发起投票</span>
        ${svgOf('chevronRight', 'fan-pub-row__arrow')}
      </button>
      <button type="button" class="fan-pub-row" data-act="settings" aria-expanded="false">
        <span class="fan-pub-row__icon">${svgOf('chevronDown')}</span>
        <span class="fan-pub-row__text">更多设置</span>
      </button>
      <div class="fan-pub-settings" id="pubSettings" hidden>
        <label class="fan-pub-setting">
          <span>允许评论</span>
          <span class="fan-switch"><input type="checkbox" checked><span class="fan-switch__track"><span class="fan-switch__thumb"></span></span></span>
        </label>
        <label class="fan-pub-setting">
          <span>公开可见</span>
          <span class="fan-switch"><input type="checkbox" checked><span class="fan-switch__track"><span class="fan-switch__thumb"></span></span></span>
        </label>
      </div>
    </div>
  </div>

  <div class="fan-pub-actions">
    <button type="button" class="fan-pub-action fan-pub-action--question" data-publish="question">
      <span class="fan-pub-action__icon">${svgOf('question')}</span><span>提问题</span>
    </button>
    <button type="button" class="fan-pub-action fan-pub-action--answer" data-publish="answer">
      <span class="fan-pub-action__icon">${svgOf('doc')}</span><span>写回答</span>
    </button>
    <button type="button" class="fan-pub-action fan-pub-action--article" data-publish="article">
      <span class="fan-pub-action__icon">${svgOf('edit')}</span><span>发文章</span>
    </button>
  </div>`;

const titleEl = document.getElementById('pubTitle');
const bodyEl = document.getElementById('pubBody');
const circleTextEl = document.querySelector('[data-circle-text]');
const locationTextEl = document.querySelector('[data-location-text]');
const settingsEl = document.getElementById('pubSettings');
const mediaEl = document.getElementById('pubMedia');

/* ---------- 草稿恢复 ---------- */
const draft = storage.get('fan_publish_draft', null);
if (draft) {
  titleEl.value = draft.title || '';
  bodyEl.value = draft.body || '';
}

/* ---------- 顶栏：关闭 / 草稿 ---------- */
header.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="close"]')) {
    if (document.referrer && document.referrer.startsWith(location.origin)) history.back();
    else location.href = 'index.html';
    return;
  }
  if (e.target.closest('[data-act="draft"]')) {
    storage.set('fan_publish_draft', { title: titleEl.value, body: bodyEl.value, time: new Date().toISOString() });
    showToast('草稿已保存', { type: 'success' });
  }
});

/* ---------- 发布到圈子（循环切换） ---------- */
function syncCircle() {
  circleTextEl.textContent = CIRCLES[circleIndex];
}

/* ---------- 媒体区 ---------- */
function renderMedia() {
  const addTile = `
    <button type="button" class="fan-pub-media__tile" data-act="add-media">
      ${svgOf('plus')}<span>图片/视频</span>
    </button>`;
  const aiTile = `
    <button type="button" class="fan-pub-media__tile fan-pub-media__tile--ai" data-act="text-image">
      ${svgOf('image')}<span>文字转图</span>
    </button>`;
  const preview = hasMedia
    ? `<span class="fan-pub-media__preview">
        <img src="images/illustrations/feed-1.svg" alt="已添加的图片">
        <button type="button" class="fan-pub-media__remove" data-act="remove-media" aria-label="移除图片">${svgOf('close')}</button>
      </span>`
    : '';
  mediaEl.innerHTML = preview + addTile + aiTile;
}

function toggleMedia() {
  if (hasMedia) {
    showToast('示例图片已添加，可点击右上角移除', { type: 'info' });
    return;
  }
  hasMedia = true;
  renderMedia();
  showToast('已添加一张示例图片', { type: 'success' });
}

/* ---------- 工具栏 / 行 ---------- */
function insertAtCursor(text) {
  const start = bodyEl.selectionStart || bodyEl.value.length;
  bodyEl.value = bodyEl.value.slice(0, start) + text + bodyEl.value.slice(bodyEl.selectionEnd || start);
  bodyEl.focus();
  bodyEl.setSelectionRange(start + text.length, start + text.length);
}

/* ---------- AI 润色 ---------- */
const POLISH_RULES = [
  [/我觉得/g, '个人认为'],
  [/其实/g, '实际上'],
  [/但是/g, '然而'],
  [/太([好差强])/g, '非常$1'],
  [/好好/g, '认真'],
  [/挺/g, '十分'],
  [/然后/g, '接着'],
  [/吧([。！？]|$)/g, '$1'],
];

function polishText(text) {
  let out = text;
  POLISH_RULES.forEach(([re, to]) => { out = out.replace(re, to); });
  if (!/[。！？!?]$/.test(out)) out += '。';
  return out;
}

async function openPolish() {
  const text = bodyEl.value.trim();
  if (text.length < 10) {
    showToast('先写点内容（至少 10 字）再润色', { type: 'error' });
    return;
  }
  const polished = polishText(text);
  const ok = await showModal({
    title: 'AI 润色建议',
    content: `
      <div class="fan-polish-body">
        <div class="fan-polish-block">
          <span class="fan-polish-block__label">原文</span>
          <p class="fan-polish-block__text">${escapeHtml(text)}</p>
        </div>
        <div class="fan-polish-block fan-polish-block--new">
          <span class="fan-polish-block__label">润色后</span>
          <p class="fan-polish-block__text">${escapeHtml(polished)}</p>
        </div>
      </div>`,
    confirmText: '采用润色',
    cancelText: '保留原文',
  });
  if (ok) {
    bodyEl.value = polished;
    showToast('已采用 AI 润色', { type: 'success' });
  } else {
    showToast('已保留原文', { type: 'info' });
  }
}

/* ---------- 发布成功动画 ---------- */
function showSuccessModal(desc, onClose) {
  const root = document.getElementById('fan-modal-root');
  const overlay = document.createElement('div');
  overlay.className = 'fan-modal-overlay';
  overlay.innerHTML = `
    <div class="fan-modal" role="dialog" aria-modal="true" aria-label="发布成功">
      <div class="fan-modal__body">
        <div class="fan-success">
          <div class="fan-success__icon">${svgOf('check')}</div>
          <h3 class="fan-success__title">发布成功</h3>
          <p class="fan-success__desc">${escapeHtml(desc)}</p>
        </div>
      </div>
    </div>`;
  root.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('is-show'));
  setTimeout(() => {
    overlay.classList.add('is-leaving');
    setTimeout(() => {
      overlay.remove();
      if (onClose) onClose();
    }, 200);
  }, 1300);
}

/* ---------- 发布校验 ---------- */
function publish(kind) {
  const title = titleEl.value.trim();
  const body = bodyEl.value.trim();
  if (kind === 'question') {
    if (title.length < 5) {
      showToast('问题标题需为 5-60 字', { type: 'error' });
      titleEl.focus();
      return;
    }
    const item = {
      id: `q-${Date.now()}`,
      title,
      body,
      answers: 0,
      reads: 0,
      time: new Date().toISOString(),
      author: storage.get('fan_profile', {}).name || '水亦未止',
    };
    storage.set('fan_my_questions', [item, ...storage.get('fan_my_questions', [])]);
    storage.remove('fan_publish_draft');
    showSuccessModal('问题已保存到本地，可在问题详情页查看', () => {
      location.href = 'question.html?id=q1';
    });
    return;
  }
  if (kind === 'answer') {
    if (title.length < 5) {
      showToast('关联问题需为 5-60 字', { type: 'error' });
      titleEl.focus();
      return;
    }
    if (body.length < 10) {
      showToast('回答内容至少 10 字，认真一点嘛', { type: 'error' });
      bodyEl.focus();
      return;
    }
    const item = {
      id: `a-${Date.now()}`,
      questionTitle: title,
      text: body,
      author: storage.get('fan_profile', {}).name || '水亦未止',
      time: new Date().toISOString(),
    };
    storage.set('fan_my_posts', [item, ...storage.get('fan_my_posts', [])]);
    storage.remove('fan_publish_draft');
    showSuccessModal('回答已保存到本地', () => { location.href = 'answer.html'; });
    return;
  }
  if (title.length < 2) {
    showToast('文章标题至少 2 个字', { type: 'error' });
    titleEl.focus();
    return;
  }
  if (body.length < 10) {
    showToast('文章内容至少 10 字', { type: 'error' });
    bodyEl.focus();
    return;
  }
  const item = {
    id: `art-${Date.now()}`,
    title,
    text: body,
    author: storage.get('fan_profile', {}).name || '水亦未止',
    time: new Date().toISOString(),
  };
  storage.set('fan_my_articles', [item, ...storage.get('fan_my_articles', [])]);
  storage.remove('fan_publish_draft');
  showSuccessModal('文章已保存到本地', () => { location.href = 'mine.html'; });
}

/* ---------- 点击委托 ---------- */
main.addEventListener('click', async (e) => {
  const action = e.target.closest('[data-act]');
  if (action) {
    const act = action.dataset.act;
    if (act === 'circle') {
      circleIndex = (circleIndex + 1) % CIRCLES.length;
      syncCircle();
      showToast(`已选择：${CIRCLES[circleIndex]}`, { type: 'info' });
    } else if (act === 'add-media') {
      toggleMedia();
    } else if (act === 'remove-media') {
      hasMedia = false;
      renderMedia();
      showToast('已移除图片', { type: 'info' });
    } else if (act === 'text-image') {
      showModal({
        title: '文字转图',
        content: '<p style="font-size:13.5px;line-height:1.8;color:var(--fan-text-2)">把正文转换成一张分享卡片。演示版暂未接入真实生成服务，可以先在正文里写下想分享的句子。</p>',
        showCancel: false,
        confirmText: '知道了',
      });
    } else if (act === 'voice') {
      showToast('语音输入即将上线', { type: 'info' });
    } else if (act === 'hash') {
      insertAtCursor('#');
    } else if (act === 'emoji') {
      insertAtCursor('😊');
    } else if (act === 'mention') {
      insertAtCursor('@');
    } else if (act === 'more') {
      showToast('更多编辑功能即将上线', { type: 'info' });
    } else if (act === 'polish') {
      openPolish();
    } else if (act === 'location') {
      locationTextEl.textContent = '标记地点 · 大连';
      showToast('已添加地点：大连', { type: 'success' });
    } else if (act === 'poll') {
      showModal({
        title: '发起投票',
        content: `
          <div class="fan-poll-form">
            <input class="fan-input" placeholder="选项一" aria-label="选项一">
            <input class="fan-input" placeholder="选项二" aria-label="选项二" style="margin-top:8px">
          </div>`,
        confirmText: '创建投票',
      }).then((ok) => {
        if (ok) showToast('投票已创建（演示）', { type: 'success' });
      });
    } else if (act === 'settings') {
      const open = settingsEl.hidden;
      settingsEl.hidden = !open;
      action.setAttribute('aria-expanded', String(open));
      action.querySelector('.fan-pub-row__icon').innerHTML = svgOf(open ? 'chevronUp' : 'chevronDown');
    }
    return;
  }
  const publishBtn = e.target.closest('[data-publish]');
  if (publishBtn) publish(publishBtn.dataset.publish);
});

/* ---------- 启动 ---------- */
renderMedia();
