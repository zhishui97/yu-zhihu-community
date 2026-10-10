/* ============================================================
   彧（yù）· 发布页
   提问 / 回答分段 / 分类单选 / 话题标签添加删除
   AI 润色（Mock 规则改写 + 前后对比弹层）/ 字数统计
   表单校验 / 发布成功动画 / 内容本地持久化
   ============================================================ */

import { initPage, svgOf, showModal, showToast } from '../components.js';
import { storage, escapeHtml } from '../utils.js';

/* ---------- 页面骨架 ---------- */
const { main } = initPage({ back: true, nav: false, title: '发布' });

const CATEGORIES = ['前端开发', '学习成长', '校园生活', '科技数码', '健康生活', '职场经验'];

let pubType = 'question';
let selectedCat = '';
let topics = [];

main.innerHTML = `
  <div class="fan-card fan-publish-card">
    <div class="fan-segment" id="pubSegment" role="tablist" aria-label="发布类型">
      <button type="button" class="fan-segment__item is-active" data-pub="question" role="tab" aria-selected="true">提问</button>
      <button type="button" class="fan-segment__item" data-pub="answer" role="tab" aria-selected="false">回答</button>
      <span class="fan-segment__thumb" aria-hidden="true"></span>
    </div>

    <div class="fan-field" id="titleField">
      <label class="fan-field__label" for="pubTitle">问题标题</label>
      <input type="text" id="pubTitle" class="fan-input" maxlength="50" placeholder="一句话描述你的问题（5-50 字）">
      <div class="fan-field__counter" data-counter-for="pubTitle">0/50</div>
    </div>
    <div class="fan-field" id="qtitleField" hidden>
      <label class="fan-field__label" for="pubQtitle">关联问题</label>
      <input type="text" id="pubQtitle" class="fan-input" maxlength="50" placeholder="你要回答的问题标题（5-50 字）">
      <div class="fan-field__counter" data-counter-for="pubQtitle">0/50</div>
    </div>

    <p class="fan-pub-title">选择分类<span class="fan-pub-title__meta">单选 · ${svgOf('info', 'fan-pub-meta-icon')}</span></p>
    <div class="fan-pub-cats" id="pubCats" role="radiogroup" aria-label="选择分类">
      ${CATEGORIES.map((c) => `
        <button type="button" class="fan-pub-cat" data-cat="${c}" role="radio" aria-checked="false">${c}</button>`).join('')}
    </div>

    <p class="fan-pub-title" style="margin-top:18px">添加话题<span class="fan-pub-title__meta">回车添加 · 最多 3 个</span></p>
    <div class="fan-pub-topics" id="pubTopics"></div>
    <input type="text" id="pubTopicAdd" class="fan-pub-topic-add" placeholder="+ 输入话题，按回车添加" maxlength="12" aria-label="添加话题">

    <div class="fan-field" id="detailField" style="margin-top:18px">
      <label class="fan-field__label" for="pubDetail">问题补充说明（选填）</label>
      <textarea id="pubDetail" class="fan-textarea" rows="4" maxlength="500" placeholder="补充问题背景，让回答者更了解你的处境…"></textarea>
      <div class="fan-field__counter" data-counter-for="pubDetail">0/500</div>
    </div>
    <div class="fan-field" id="contentField" hidden style="margin-top:18px">
      <div class="fan-pub-title">
        <span>回答内容</span>
        <span class="fan-pub-title__meta">
          <span data-counter-for="pubContent">0/1000</span>
          <button type="button" class="fan-btn fan-btn--sm fan-btn--soft" data-act="polish">${svgOf('sparkle')}AI 润色</button>
        </span>
      </div>
      <textarea id="pubContent" class="fan-textarea" rows="7" maxlength="1000" placeholder="认真分享你的经验与见解…"></textarea>
    </div>
  </div>
  <button type="button" class="fan-btn fan-btn--primary fan-btn--block fan-btn--lg fan-publish-submit" id="pubSubmit" data-act="publish">发布提问</button>`;

const segment = document.getElementById('pubSegment');
const submitBtn = document.getElementById('pubSubmit');

/* ---------- 发布类型切换 ---------- */
segment.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pub]');
  if (!btn || btn.dataset.pub === pubType) return;
  pubType = btn.dataset.pub;
  segment.classList.toggle('is-second', pubType === 'answer');
  segment.querySelectorAll('[data-pub]').forEach((b) => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  const isQ = pubType === 'question';
  document.getElementById('titleField').hidden = !isQ;
  document.getElementById('detailField').hidden = !isQ;
  document.getElementById('qtitleField').hidden = isQ;
  document.getElementById('contentField').hidden = isQ;
  submitBtn.textContent = isQ ? '发布提问' : '发布回答';
});

/* ---------- 分类单选 ---------- */
document.getElementById('pubCats').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cat]');
  if (!btn) return;
  selectedCat = btn.dataset.cat === selectedCat ? '' : btn.dataset.cat;
  document.querySelectorAll('[data-cat]').forEach((b) => {
    const active = b.dataset.cat === selectedCat;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-checked', String(active));
  });
});

/* ---------- 话题添加 / 删除 ---------- */
const topicsEl = document.getElementById('pubTopics');
const topicAddInput = document.getElementById('pubTopicAdd');

function renderTopics() {
  topicsEl.innerHTML = topics.map((t) => `
    <span class="fan-pub-topic">${escapeHtml(t)}
      <button type="button" class="fan-pub-topic__del" data-del-topic="${escapeHtml(t)}" aria-label="删除话题 ${escapeHtml(t)}">${svgOf('close')}</button>
    </span>`).join('');
}

topicAddInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ',') return;
  e.preventDefault();
  const val = topicAddInput.value.trim().replace(/^#/, '');
  if (!val) return;
  if (topics.length >= 3) {
    showToast('最多添加 3 个话题', { type: 'error' });
    return;
  }
  if (topics.includes(val)) {
    showToast('话题已存在', { type: 'info' });
    return;
  }
  topics.push(val);
  topicAddInput.value = '';
  renderTopics();
});

topicsEl.addEventListener('click', (e) => {
  const del = e.target.closest('[data-del-topic]');
  if (!del) return;
  topics = topics.filter((t) => t !== del.dataset.delTopic);
  renderTopics();
});

/* ---------- 字数统计 ---------- */
document.querySelectorAll('[data-counter-for]').forEach((counter) => {
  const targetId = counter.dataset.counterFor;
  const input = document.getElementById(targetId);
  if (!input) return;
  const update = () => { counter.textContent = `${input.value.length}/${input.maxLength}`; };
  input.addEventListener('input', update);
  update();
});

/* ---------- 校验辅助 ---------- */
function markInvalid(input, msg) {
  const field = input.closest('.fan-field');
  input.classList.add('fan-input--invalid', 'fan-textarea--invalid');
  if (!field.querySelector('.fan-field__error')) {
    const err = document.createElement('p');
    err.className = 'fan-field__error';
    err.textContent = msg;
    field.appendChild(err);
  }
}
function clearInvalid(input) {
  const field = input.closest('.fan-field');
  input.classList.remove('fan-input--invalid', 'fan-textarea--invalid');
  field.querySelector('.fan-field__error')?.remove();
}
document.querySelectorAll('.fan-input, .fan-textarea').forEach((input) => {
  input.addEventListener('input', () => clearInvalid(input));
});

/* ---------- AI 润色（Mock 规则改写） ---------- */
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
  const contentInput = document.getElementById('pubContent');
  const text = contentInput.value.trim();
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
    contentInput.value = polished;
    contentInput.dispatchEvent(new Event('input'));
    showToast('已采用 AI 润色', { type: 'success' });
  } else {
    showToast('已保留原文', { type: 'info' });
  }
}

/* ---------- 发布成功动画 ---------- */
function showSuccessModal(onClose) {
  const root = document.getElementById('fan-modal-root');
  const overlay = document.createElement('div');
  overlay.className = 'fan-modal-overlay';
  overlay.innerHTML = `
    <div class="fan-modal" role="dialog" aria-modal="true" aria-label="发布成功">
      <div class="fan-modal__body">
        <div class="fan-success">
          <div class="fan-success__icon">${svgOf('check')}</div>
          <h3 class="fan-success__title">发布成功</h3>
          <p class="fan-success__desc">感谢分享，内容已保存到本地</p>
        </div>
      </div>
    </div>`;
  root.appendChild(overlay);
  window.setTimeout(() => {
    overlay.classList.add('is-leaving');
    window.setTimeout(() => {
      overlay.remove();
      if (onClose) onClose();
    }, 200);
  }, 1400);
}

/* ---------- 发布 ---------- */
function publish() {
  const isQ = pubType === 'question';
  let ok = true;

  if (!selectedCat) {
    showToast('请先选择一个分类', { type: 'error' });
    ok = false;
  }
  if (isQ) {
    const titleInput = document.getElementById('pubTitle');
    const title = titleInput.value.trim();
    if (title.length < 5 || title.length > 50) {
      markInvalid(titleInput, '问题标题需为 5-50 字');
      ok = false;
    }
    if (!ok) return;
    const item = {
      id: `q-${Date.now()}`,
      title,
      category: selectedCat,
      topics: [...topics],
      answers: 0,
      time: new Date().toISOString(),
    };
    const list = storage.get('fan_my_questions', []);
    storage.set('fan_my_questions', [item, ...list]);
    showSuccessModal(() => { window.location.href = 'question.html?id=q1'; });
  } else {
    const qtitleInput = document.getElementById('pubQtitle');
    const contentInput = document.getElementById('pubContent');
    const qtitle = qtitleInput.value.trim();
    const content = contentInput.value.trim();
    if (qtitle.length < 5 || qtitle.length > 50) {
      markInvalid(qtitleInput, '关联问题需为 5-50 字');
      ok = false;
    } else {
      clearInvalid(qtitleInput);
    }
    if (content.length < 10) {
      markInvalid(contentInput, '回答内容至少 10 字，认真一点嘛');
      ok = false;
    } else {
      clearInvalid(contentInput);
    }
    if (!ok) return;
    const profile = storage.get('fan_profile', {});
    const user = storage.get('fan_user', null);
    const item = {
      id: `a-${Date.now()}`,
      author: profile.name || (user && user.name) || '樊博',
      seed: profile.avatarSeed ?? 5,
      text: content,
      time: new Date().toISOString(),
    };
    const list = storage.get('fan_my_posts', []);
    storage.set('fan_my_posts', [item, ...list]);
    showSuccessModal(() => { window.location.href = 'answer.html'; });
  }
}

main.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="polish"]')) openPolish();
});

submitBtn.addEventListener('click', publish);
