/* 24002120314 樊博 · 2026-12-04 */
/* ============================================================
   彧（yù）· 设置页
   个人资料表单校验 / SVG 头像选择弹层 / 主题模式三档
   夜间模式开关 / 通知开关 / 清除缓存与历史 / 开发者信息
   ============================================================ */

import {
  initPage,
  svgOf,
  fanAvatar,
  showModal,
  showToast,
} from '../components.js';
import { storage, escapeHtml, applyTheme, getTheme } from '../utils.js';

const { main } = initPage({ back: true, nav: false, title: '设置' });

/* ---------- 主题状态 ---------- */
const sysMedia = window.matchMedia('(prefers-color-scheme: dark)');
const savedTheme = storage.get('fan_theme', null);
const MODES = ['light', 'dark', 'system'];
let mode = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'system';

function setRawTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'dark' ? '#0f1116' : '#f4f5f8');
}

/* 跟随系统：不写入本地存储，实时响应系统变化 */
sysMedia.addEventListener('change', (e) => {
  if (mode === 'system') setRawTheme(e.matches ? 'dark' : 'light');
});

/* ---------- 资料状态 ---------- */
const savedProfile = storage.get('fan_profile', {});
const user = storage.get('fan_user', null);
let avatarSeed = savedProfile.avatarSeed ?? 5;

/* ---------- 页面结构 ---------- */
const notify = storage.get('fan_notify_settings', { like: true, comment: true, system: true });
const defaultName = savedProfile.name || (user && user.name) || '樊博';

function switchHTML(key, label, desc, checked, dataKey) {
  return `
  <div class="fan-setting-row">
    <div>
      <p class="fan-setting-row__label">${label}</p>
      <p class="fan-setting-row__desc">${desc}</p>
    </div>
    <label class="fan-switch">
      <input type="checkbox" data-notify="${dataKey}" ${checked ? 'checked' : ''} aria-label="${label}">
      <span class="fan-switch__track"><span class="fan-switch__thumb"></span></span>
    </label>
  </div>`;
}

main.innerHTML = `
  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">个人资料</h2>
    <div class="fan-card">
      <div class="fan-setting-row fan-avatar-row">
        <div>
          <p class="fan-setting-row__label">头像</p>
          <p class="fan-setting-row__desc">SVG 渐变字头像 · 8 款可选</p>
        </div>
        <div class="fan-setting-row__control">
          <span class="fan-avatar-row__preview" id="avatarPreview">${fanAvatar(defaultName, avatarSeed, 52)}</span>
          <button type="button" class="fan-btn fan-btn--sm fan-btn--ghost" data-act="pick-avatar">更换</button>
        </div>
      </div>
      <div class="fan-profile-form">
        <div class="fan-field">
          <label class="fan-field__label" for="profileName">昵称</label>
          <input type="text" id="profileName" class="fan-input" maxlength="12" value="${escapeHtml(defaultName)}" placeholder="2-12 个字符" autocomplete="off">
        </div>
        <div class="fan-field">
          <label class="fan-field__label" for="profileBio">签名</label>
          <textarea id="profileBio" class="fan-textarea" rows="2" maxlength="60" placeholder="一句话介绍自己">${escapeHtml(savedProfile.bio || '')}</textarea>
        </div>
        <div class="fan-field">
          <label class="fan-field__label" for="profileSchool">学校</label>
          <input type="text" id="profileSchool" class="fan-input" maxlength="20" value="${escapeHtml(savedProfile.school || '')}" placeholder="大连东软信息学院" autocomplete="off">
        </div>
        <div class="fan-field">
          <label class="fan-field__label" for="profileMajor">专业</label>
          <input type="text" id="profileMajor" class="fan-input" maxlength="20" value="${escapeHtml(savedProfile.major || '')}" placeholder="软件工程" autocomplete="off">
        </div>
        <button type="button" class="fan-btn fan-btn--primary fan-btn--block" data-act="save-profile">保存资料</button>
      </div>
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">外观设置</h2>
    <div class="fan-card">
      <div class="fan-setting-row">
        <div>
          <p class="fan-setting-row__label">主题模式</p>
          <p class="fan-setting-row__desc">跟随系统时夜间模式自动切换</p>
        </div>
        <div class="fan-tabs fan-theme-tabs" id="themeTabs" role="tablist" aria-label="主题模式">
          <button type="button" class="fan-tabs__item" role="tab" data-theme-mode="light" aria-selected="false">浅色</button>
          <button type="button" class="fan-tabs__item" role="tab" data-theme-mode="dark" aria-selected="false">深色</button>
          <button type="button" class="fan-tabs__item" role="tab" data-theme-mode="system" aria-selected="false">跟随系统</button>
        </div>
      </div>
      <div class="fan-setting-row">
        <div>
          <p class="fan-setting-row__label">夜间模式</p>
          <p class="fan-setting-row__desc">快速切换深色主题</p>
        </div>
        <label class="fan-switch">
          <input type="checkbox" id="nightSwitch" aria-label="夜间模式">
          <span class="fan-switch__track"><span class="fan-switch__thumb"></span></span>
        </label>
      </div>
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">消息通知</h2>
    <div class="fan-card">
      ${switchHTML('like', '点赞通知', '有人赞同你的内容时提醒', notify.like, 'like')}
      ${switchHTML('comment', '评论通知', '有人评论或回复你时提醒', notify.comment, 'comment')}
      ${switchHTML('system', '系统通知', '社区公告与活动推送', notify.system, 'system')}
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">通用</h2>
    <div class="fan-card">
      <button type="button" class="fan-setting-row" style="width:100%" data-act="clear-history">
        <span class="fan-setting-row__label">清除搜索历史</span>
        ${svgOf('chevronRight', 'fan-list-item__arrow')}
      </button>
      <button type="button" class="fan-setting-row" style="width:100%" data-act="clear-cache">
        <span class="fan-setting-row__label">清除缓存</span>
        <span class="fan-setting-row__hint">12.4MB${svgOf('chevronRight', 'fan-list-item__arrow')}</span>
      </button>
      <button type="button" class="fan-setting-row" style="width:100%" data-act="check-update">
        <span class="fan-setting-row__label">检查更新</span>
        <span class="fan-setting-row__hint">v1.0.0${svgOf('chevronRight', 'fan-list-item__arrow')}</span>
      </button>
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">开发者信息</h2>
    <div class="fan-card fan-dev">
      <div class="fan-dev__row"><span>姓名</span><b>樊博</b></div>
      <div class="fan-dev__row"><span>学号</span><b>24002120314</b></div>
      <div class="fan-dev__row"><span>学校</span><b>大连东软信息学院</b></div>
      <div class="fan-dev__row"><span>版本</span><b>v1.0.0</b></div>
    </div>
  </section>`;

/* ---------- 主题模式切换 ---------- */
const nightSwitch = document.getElementById('nightSwitch');
const themeTabs = document.getElementById('themeTabs');

function setMode(m) {
  mode = m;
  if (m === 'system') {
    storage.remove('fan_theme');
    setRawTheme(sysMedia.matches ? 'dark' : 'light');
  } else {
    applyTheme(m);
  }
  const idx = MODES.indexOf(m);
  themeTabs.querySelectorAll('[data-theme-mode]').forEach((btn, i) => {
    const active = i === idx;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  nightSwitch.checked = getTheme() === 'dark';
}
setMode(mode);

themeTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-theme-mode]');
  if (btn && btn.dataset.themeMode !== mode) setMode(btn.dataset.themeMode);
});

nightSwitch.addEventListener('change', () => {
  setMode(nightSwitch.checked ? 'dark' : 'light');
});

/* ---------- 通知开关 ---------- */
document.querySelectorAll('[data-notify]').forEach((input) => {
  input.addEventListener('change', () => {
    notify[input.dataset.notify] = input.checked;
    storage.set('fan_notify_settings', notify);
  });
});

/* ---------- 头像选择弹层 ---------- */
const avatarPreview = document.getElementById('avatarPreview');
const nameInput = document.getElementById('profileName');

function openAvatarPicker() {
  const root = document.getElementById('fan-modal-root');
  const overlay = document.createElement('div');
  overlay.className = 'fan-modal-overlay';
  const name = nameInput.value.trim() || '彧';
  overlay.innerHTML = `
    <div class="fan-modal" role="dialog" aria-modal="true" aria-label="选择头像">
      <h3 class="fan-modal__title">选择头像</h3>
      <div class="fan-modal__body">
        <div class="fan-avatar-grid">
          ${Array.from({ length: 8 }, (_, i) => `
            <button type="button" class="fan-avatar-cell${i === avatarSeed ? ' is-active' : ''}" data-seed="${i}" aria-label="头像样式 ${i + 1}">
              ${fanAvatar(name, i, 46)}
            </button>`).join('')}
        </div>
      </div>
      <div class="fan-modal__actions">
        <button type="button" class="fan-btn fan-btn--ghost" data-act="cancel">取消</button>
        <button type="button" class="fan-btn fan-btn--primary" data-act="confirm">使用该头像</button>
      </div>
    </div>`;
  root.appendChild(overlay);
  let picked = avatarSeed;
  const close = (val) => {
    overlay.classList.add('is-leaving');
    document.removeEventListener('keydown', onKey);
    window.setTimeout(() => overlay.remove(), 200);
    if (val !== null) {
      avatarSeed = val;
      avatarPreview.innerHTML = fanAvatar(name, avatarSeed, 52);
      storage.set('fan_profile', { ...storage.get('fan_profile', {}), avatarSeed });
      showToast('头像已更新，记得保存资料', { type: 'success' });
    }
  };
  const onKey = (e) => { if (e.key === 'Escape') close(null); };
  document.addEventListener('keydown', onKey);
  overlay.addEventListener('click', (e) => {
    const cell = e.target.closest('[data-seed]');
    if (cell) {
      picked = Number(cell.dataset.seed);
      overlay.querySelectorAll('[data-seed]').forEach((c) => {
        c.classList.toggle('is-active', Number(c.dataset.seed) === picked);
      });
      return;
    }
    if (e.target.closest('[data-act="confirm"]')) { close(picked); return; }
    if (e.target.closest('[data-act="cancel"]')) { close(null); return; }
    if (e.target === overlay) close(null);
  });
}

/* ---------- 表单校验与保存 ---------- */
const bioInput = document.getElementById('profileBio');
const schoolInput = document.getElementById('profileSchool');
const majorInput = document.getElementById('profileMajor');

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
[nameInput, bioInput, schoolInput, majorInput].forEach((input) => {
  input.addEventListener('input', () => clearInvalid(input));
});

function saveProfile() {
  const name = nameInput.value.trim();
  const bio = bioInput.value.trim();
  let ok = true;
  if (name.length < 2 || name.length > 12) {
    markInvalid(nameInput, '昵称需为 2-12 个字符');
    ok = false;
  }
  if (bio.length > 60) {
    markInvalid(bioInput, '签名不能超过 60 字');
    ok = false;
  }
  if (!ok) {
    showToast('请检查表单填写', { type: 'error' });
    return;
  }
  storage.set('fan_profile', {
    name,
    bio,
    school: schoolInput.value.trim(),
    major: majorInput.value.trim(),
    avatarSeed,
  });
  showToast('资料已保存，可在个人中心查看', { type: 'success' });
}

/* ---------- 通用操作 ---------- */
main.addEventListener('click', async (e) => {
  if (e.target.closest('[data-act="pick-avatar"]')) {
    openAvatarPicker();
    return;
  }
  if (e.target.closest('[data-act="save-profile"]')) {
    saveProfile();
    return;
  }
  const clearHistory = e.target.closest('[data-act="clear-history"]');
  if (clearHistory) {
    const ok = await showModal({
      title: '清除搜索历史',
      content: '<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">将删除全部搜索历史记录，此操作不可恢复。</p>',
      confirmText: '清除',
    });
    if (ok) {
      storage.remove('fan_search_history');
      showToast('搜索历史已清除', { type: 'success' });
    }
    return;
  }
  const clearCache = e.target.closest('[data-act="clear-cache"]');
  if (clearCache) {
    const ok = await showModal({
      title: '清除缓存',
      content: '<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">将清理页面缓存数据（演示数据 12.4MB），不影响你的收藏与发布内容。</p>',
      confirmText: '清除',
    });
    if (ok) {
      storage.set('fan_cache_size', 0);
      showToast('已清理缓存 12.4MB', { type: 'success' });
    }
    return;
  }
  const checkUpdate = e.target.closest('[data-act="check-update"]');
  if (checkUpdate) {
    showToast('当前已是最新版本 v1.0.0', { type: 'success' });
  }
});
