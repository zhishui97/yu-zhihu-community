/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 发布页（知乎暗色还原）
   全屏编辑器 / 发布到圈子 / 图片·文字转图 / 工具栏 /
   标记地点·发起投票·更多设置 / 底部三入口 / 草稿与 AI 润色
   ============================================================ */

import { fanInitPage, fanSvgOf, fanShowModal, fanShowToast } from '../components.js';
import { fanStorage, fanEscapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main, header } = fanInitPage({
  nav: false,
  headerCustom: `
    <div class="fan-pub-top">
      <button type="button" class="fan-zh-icon-btn" data-act="close" aria-label="关闭">
        ${fanSvgOf('close')}
      </button>
      <button type="button" class="fan-pub-draft" data-act="draft">
        ${fanSvgOf('doc')}<span>草稿</span>
      </button>
    </div>`,
});
main.classList.add('fan-main--flush');

/* ---------- 内容 ---------- */
const fanCircles = ['发布到圈子', '前端开发圈子', '校园生活圈子', '知识分享圈子'];
let fanCircleIndex = 0;
let fanHasMedia = false;

main.innerHTML = `
  <div class="fan-pub-compose">
    <button type="button" class="fan-pub-circle" data-act="circle">
      ${fanSvgOf('target')}<span data-circle-text>发布到圈子</span>${fanSvgOf('chevronDown')}
    </button>

    <label class="fan-pub-label" for="fanPubTitle">标题</label>
    <input id="fanPubTitle" class="fan-pub-title" type="text" maxlength="60"
      placeholder="用 1 图分享你的鲜活生活..." autocomplete="off">
    <textarea id="fanPubBody" class="fan-pub-body" maxlength="2000" aria-label="正文"></textarea>

    <div class="fan-pub-media" id="fanPubMedia">
      <button type="button" class="fan-pub-media__tile" data-act="add-media">
        ${fanSvgOf('plus')}<span>图片/视频</span>
      </button>
      <button type="button" class="fan-pub-media__tile fan-pub-media__tile--ai" data-act="text-image">
        ${fanSvgOf('image')}<span>文字转图</span>
      </button>
    </div>

    <div class="fan-pub-toolbar">
      <button type="button" class="fan-pub-tool" data-act="voice" aria-label="语音">${fanSvgOf('mic')}</button>
      <button type="button" class="fan-pub-tool" data-act="add-media" aria-label="图片">${fanSvgOf('image')}</button>
      <button type="button" class="fan-pub-tool" data-act="hash" aria-label="话题">${fanSvgOf('hash')}</button>
      <button type="button" class="fan-pub-tool" data-act="emoji" aria-label="表情">${fanSvgOf('smile')}</button>
      <button type="button" class="fan-pub-tool" data-act="mention" aria-label="提及">${fanSvgOf('at')}</button>
      <button type="button" class="fan-pub-tool" data-act="more" aria-label="更多">${fanSvgOf('more')}</button>
      <span class="fan-pub-toolbar__divider" aria-hidden="true"></span>
      <button type="button" class="fan-pub-tool fan-pub-tool--magic" data-act="polish" aria-label="AI 润色">${fanSvgOf('magic')}</button>
    </div>

    <div class="fan-pub-hr"></div>

    <div class="fan-pub-rows">
      <button type="button" class="fan-pub-row" data-act="location">
        <span class="fan-pub-row__icon">${fanSvgOf('location')}</span>
        <span class="fan-pub-row__text" data-location-text>标记地点</span>
        ${fanSvgOf('chevronRight', 'fan-pub-row__arrow')}
      </button>
      <button type="button" class="fan-pub-row" data-act="poll">
        <span class="fan-pub-row__icon">${fanSvgOf('poll')}</span>
        <span class="fan-pub-row__text">发起投票</span>
        ${fanSvgOf('chevronRight', 'fan-pub-row__arrow')}
      </button>
      <button type="button" class="fan-pub-row" data-act="settings" aria-expanded="false">
        <span class="fan-pub-row__icon">${fanSvgOf('chevronDown')}</span>
        <span class="fan-pub-row__text">更多设置</span>
      </button>
      <div class="fan-pub-settings" id="fanPubSettings" hidden>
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
      <span class="fan-pub-action__icon">${fanSvgOf('question')}</span><span>提问题</span>
    </button>
    <button type="button" class="fan-pub-action fan-pub-action--answer" data-publish="answer">
      <span class="fan-pub-action__icon">${fanSvgOf('doc')}</span><span>写回答</span>
    </button>
    <button type="button" class="fan-pub-action fan-pub-action--article" data-publish="article">
      <span class="fan-pub-action__icon">${fanSvgOf('edit')}</span><span>发文章</span>
    </button>
  </div>`;

const fanTitleEl = document.getElementById('fanPubTitle');
const fanBodyEl = document.getElementById('fanPubBody');
const fanCircleTextEl = document.querySelector('[data-circle-text]');
const fanLocationTextEl = document.querySelector('[data-location-text]');
const fanSettingsEl = document.getElementById('fanPubSettings');
const fanMediaEl = document.getElementById('fanPubMedia');

/* ---------- 草稿恢复 ---------- */
const fanDraft = fanStorage.get('fan_publish_draft', null);
if (fanDraft) {
  fanTitleEl.value = fanDraft.title || '';
  fanBodyEl.value = fanDraft.body || '';
}

/* ---------- 顶栏：关闭 / 草稿 ---------- */
header.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="close"]')) {
    if (document.referrer && document.referrer.startsWith(location.origin)) history.back();
    else location.href = 'index.html';
    return;
  }
  if (e.target.closest('[data-act="draft"]')) {
    fanStorage.set('fan_publish_draft', { title: fanTitleEl.value, body: fanBodyEl.value, time: new Date().toISOString() });
    fanShowToast('草稿已保存', { type: 'success' });
  }
});

/* ---------- 发布到圈子（循环切换） ---------- */
function fanSyncCircle() {
  fanCircleTextEl.textContent = fanCircles[fanCircleIndex];
}

/* ---------- 媒体区 ---------- */
function fanRenderMedia() {
  const addTile = `
    <button type="button" class="fan-pub-media__tile" data-act="add-media">
      ${fanSvgOf('plus')}<span>图片/视频</span>
    </button>`;
  const aiTile = `
    <button type="button" class="fan-pub-media__tile fan-pub-media__tile--ai" data-act="text-image">
      ${fanSvgOf('image')}<span>文字转图</span>
    </button>`;
  const preview = fanHasMedia
    ? `<span class="fan-pub-media__preview">
        <img src="images/illustrations/feed-1.svg" alt="已添加的图片">
        <button type="button" class="fan-pub-media__remove" data-act="remove-media" aria-label="移除图片">${fanSvgOf('close')}</button>
      </span>`
    : '';
  fanMediaEl.innerHTML = preview + addTile + aiTile;
}

function fanToggleMedia() {
  if (fanHasMedia) {
    fanShowToast('示例图片已添加，可点击右上角移除', { type: 'info' });
    return;
  }
  fanHasMedia = true;
  fanRenderMedia();
  fanShowToast('已添加一张示例图片', { type: 'success' });
}

/* ---------- 工具栏 / 行 ---------- */
function fanInsertAtCursor(text) {
  const start = fanBodyEl.selectionStart || fanBodyEl.value.length;
  fanBodyEl.value = fanBodyEl.value.slice(0, start) + text + fanBodyEl.value.slice(fanBodyEl.selectionEnd || start);
  fanBodyEl.focus();
  fanBodyEl.setSelectionRange(start + text.length, start + text.length);
}

/* ---------- AI 润色 ---------- */
const fanPolishRules = [
  [/我觉得/g, '个人认为'],
  [/其实/g, '实际上'],
  [/但是/g, '然而'],
  [/太([好差强])/g, '非常$1'],
  [/好好/g, '认真'],
  [/挺/g, '十分'],
  [/然后/g, '接着'],
  [/吧([。！？]|$)/g, '$1'],
];

function fanPolishText(text) {
  let out = text;
  fanPolishRules.forEach(([re, to]) => { out = out.replace(re, to); });
  if (!/[。！？!?]$/.test(out)) out += '。';
  return out;
}

async function fanOpenPolish() {
  const text = fanBodyEl.value.trim();
  if (text.length < 10) {
    fanShowToast('先写点内容（至少 10 字）再润色', { type: 'error' });
    return;
  }
  const polished = fanPolishText(text);
  const ok = await fanShowModal({
    title: 'AI 润色建议',
    content: `
      <div class="fan-polish-body">
        <div class="fan-polish-block">
          <span class="fan-polish-block__label">原文</span>
          <p class="fan-polish-block__text">${fanEscapeHtml(text)}</p>
        </div>
        <div class="fan-polish-block fan-polish-block--new">
          <span class="fan-polish-block__label">润色后</span>
          <p class="fan-polish-block__text">${fanEscapeHtml(polished)}</p>
        </div>
      </div>`,
    confirmText: '采用润色',
    cancelText: '保留原文',
  });
  if (ok) {
    fanBodyEl.value = polished;
    fanShowToast('已采用 AI 润色', { type: 'success' });
  } else {
    fanShowToast('已保留原文', { type: 'info' });
  }
}

/* ---------- 发布成功动画 ---------- */
function fanShowSuccessModal(desc, onClose) {
  const root = document.getElementById('fan-modal-root');
  const overlay = document.createElement('div');
  overlay.className = 'fan-modal-overlay';
  overlay.innerHTML = `
    <div class="fan-modal" role="dialog" aria-modal="true" aria-label="发布成功">
      <div class="fan-modal__body">
        <div class="fan-success">
          <div class="fan-success__icon">${fanSvgOf('check')}</div>
          <h3 class="fan-success__title">发布成功</h3>
          <p class="fan-success__desc">${fanEscapeHtml(desc)}</p>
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
function fanPublish(kind) {
  const title = fanTitleEl.value.trim();
  const body = fanBodyEl.value.trim();
  if (kind === 'question') {
    if (title.length < 5) {
      fanShowToast('问题标题需为 5-60 字', { type: 'error' });
      fanTitleEl.focus();
      return;
    }
    const item = {
      id: `q-${Date.now()}`,
      title,
      body,
      answers: 0,
      reads: 0,
      time: new Date().toISOString(),
      author: fanStorage.get('fan_profile', {}).name || '水亦未止',
    };
    fanStorage.set('fan_my_questions', [item, ...fanStorage.get('fan_my_questions', [])]);
    fanStorage.remove('fan_publish_draft');
    fanShowSuccessModal('问题已保存到本地，可在问题详情页查看', () => {
      location.href = 'question.html?id=q1';
    });
    return;
  }
  if (kind === 'answer') {
    if (title.length < 5) {
      fanShowToast('关联问题需为 5-60 字', { type: 'error' });
      fanTitleEl.focus();
      return;
    }
    if (body.length < 10) {
      fanShowToast('回答内容至少 10 字，认真一点嘛', { type: 'error' });
      fanBodyEl.focus();
      return;
    }
    const item = {
      id: `a-${Date.now()}`,
      questionTitle: title,
      text: body,
      author: fanStorage.get('fan_profile', {}).name || '水亦未止',
      time: new Date().toISOString(),
    };
    fanStorage.set('fan_my_posts', [item, ...fanStorage.get('fan_my_posts', [])]);
    fanStorage.remove('fan_publish_draft');
    fanShowSuccessModal('回答已保存到本地', () => { location.href = 'answer.html'; });
    return;
  }
  if (title.length < 2) {
    fanShowToast('文章标题至少 2 个字', { type: 'error' });
    fanTitleEl.focus();
    return;
  }
  if (body.length < 10) {
    fanShowToast('文章内容至少 10 字', { type: 'error' });
    fanBodyEl.focus();
    return;
  }
  const item = {
    id: `art-${Date.now()}`,
    title,
    text: body,
    author: fanStorage.get('fan_profile', {}).name || '水亦未止',
    time: new Date().toISOString(),
  };
  fanStorage.set('fan_my_articles', [item, ...fanStorage.get('fan_my_articles', [])]);
  fanStorage.remove('fan_publish_draft');
  fanShowSuccessModal('文章已保存到本地', () => { location.href = 'mine.html'; });
}

/* ---------- 点击委托 ---------- */
main.addEventListener('click', async (e) => {
  const action = e.target.closest('[data-act]');
  if (action) {
    const act = action.dataset.act;
    if (act === 'circle') {
      fanCircleIndex = (fanCircleIndex + 1) % fanCircles.length;
      fanSyncCircle();
      fanShowToast(`已选择：${fanCircles[fanCircleIndex]}`, { type: 'info' });
    } else if (act === 'add-media') {
      fanToggleMedia();
    } else if (act === 'remove-media') {
      fanHasMedia = false;
      fanRenderMedia();
      fanShowToast('已移除图片', { type: 'info' });
    } else if (act === 'text-image') {
      fanShowModal({
        title: '文字转图',
        content: '<p style="font-size:13.5px;line-height:1.8;color:var(--fan-text-2)">把正文转换成一张分享卡片。演示版暂未接入真实生成服务，可以先在正文里写下想分享的句子。</p>',
        showCancel: false,
        confirmText: '知道了',
      });
    } else if (act === 'voice') {
      fanShowToast('语音输入即将上线', { type: 'info' });
    } else if (act === 'hash') {
      fanInsertAtCursor('#');
    } else if (act === 'emoji') {
      fanInsertAtCursor('😊');
    } else if (act === 'mention') {
      fanInsertAtCursor('@');
    } else if (act === 'more') {
      fanShowToast('更多编辑功能即将上线', { type: 'info' });
    } else if (act === 'polish') {
      fanOpenPolish();
    } else if (act === 'location') {
      fanLocationTextEl.textContent = '标记地点 · 大连';
      fanShowToast('已添加地点：大连', { type: 'success' });
    } else if (act === 'poll') {
      fanShowModal({
        title: '发起投票',
        content: `
          <div class="fan-poll-form">
            <input class="fan-input" placeholder="选项一" aria-label="选项一">
            <input class="fan-input" placeholder="选项二" aria-label="选项二" style="margin-top:8px">
          </div>`,
        confirmText: '创建投票',
      }).then((ok) => {
        if (ok) fanShowToast('投票已创建（演示）', { type: 'success' });
      });
    } else if (act === 'settings') {
      const open = fanSettingsEl.hidden;
      fanSettingsEl.hidden = !open;
      action.setAttribute('aria-expanded', String(open));
      action.querySelector('.fan-pub-row__icon').innerHTML = fanSvgOf(open ? 'chevronUp' : 'chevronDown');
    }
    return;
  }
  const publishBtn = e.target.closest('[data-publish]');
  if (publishBtn) fanPublish(publishBtn.dataset.publish);
});

/* ---------- 启动 ---------- */
fanRenderMedia();
