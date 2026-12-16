/* 24002120314 樊博 · 2026-12-09 */
/* ============================================================
   彧（yù）· 设置页
   基本设置 / 消息与推送 / 账号设置 / 隐私设置 / 关于与帮助
   ============================================================ */

import {
  fanInitPage,
  fanSvgOf,
  fanAvatar,
  fanShowModal,
  fanShowToast,
} from '../components.js';
import { fanStorage, fanEscapeHtml } from '../utils.js';

const { main } = fanInitPage({ back: true, nav: false, title: '设置' });

const fanDefaults = {
  contacts: false,
  followSystem: true,
  watermark: true,
  sound: true,
  doubleLike: true,
  agreePublic: true,
  recommendPeople: true,
  bugFeedback: true,
};

const fanState = { ...fanDefaults, ...fanStorage.get('fan_settings', {}) };
const fanUser = fanStorage.get('fan_user', null);
const fanProfile = fanStorage.get('fan_profile', {});
const fanUserName = fanProfile.name || (fanUser && fanUser.name) || '樊博';
const fanAvatarSeed = fanProfile.avatarSeed ?? 5;

function fanSwitchRow(key, label, desc, checked) {
  return `
  <div class="fan-setting-row">
    <div class="fan-setting-row__main">
      <p class="fan-setting-row__label">${label}</p>
      ${desc ? `<p class="fan-setting-row__desc">${desc}</p>` : ''}
    </div>
    <label class="fan-switch">
      <input type="checkbox" data-setting="${key}" ${checked ? 'checked' : ''} aria-label="${label}">
      <span class="fan-switch__track"><span class="fan-switch__thumb"></span></span>
    </label>
  </div>`;
}

function fanLinkRow(label, desc, hint = '') {
  return `
  <button type="button" class="fan-setting-row fan-setting-row--link" data-act="row-tip" data-label="${label}">
    <span class="fan-setting-row__main">
      <span class="fan-setting-row__label">${label}</span>
      ${desc ? `<span class="fan-setting-row__desc">${desc}</span>` : ''}
    </span>
    <span class="fan-setting-row__value">${hint}${fanSvgOf('chevronRight')}</span>
  </button>`;
}

main.innerHTML = `
  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">基本设置</h2>
    <div class="fan-settings-card">
      ${fanSwitchRow('contacts', '查看通讯录好友', '开启后，他人也可以从通讯录中发现我的知乎账号', fanState.contacts)}
      ${fanSwitchRow('followSystem', '黑暗模式跟随系统设置', '', fanState.followSystem)}
      ${fanSwitchRow('watermark', '水印图片', '上传的图片在查看原图、保存和分享时，显示水印', fanState.watermark)}
      ${fanSwitchRow('sound', '内置音效', '应用内震动反馈', fanState.sound)}
      ${fanSwitchRow('doubleLike', '双击赞同', '', fanState.doubleLike)}
      ${fanSwitchRow('agreePublic', '赞同内容公开', '关闭后，后续你的赞同内容仅自己可见', fanState.agreePublic)}
      ${fanLinkRow('屏蔽关键词')}
      ${fanLinkRow('管理黑名单')}
      ${fanLinkRow('不看他的动态')}
      ${fanLinkRow('我的关注列表', '', '公开可见')}
      ${fanLinkRow('未成年人模式')}
      ${fanLinkRow('字体大小', '调节回答正文字体')}
      ${fanLinkRow('视频播放设置')}
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">消息与推送</h2>
    <div class="fan-settings-card">
      ${fanLinkRow('消息设置')}
      ${fanLinkRow('推送通知设置')}
      ${fanLinkRow('卡片贴纸设置', '', '<span class="fan-settings-badge">盐选会员专享</span>')}
      ${fanLinkRow('内容兴趣偏好')}
      ${fanSwitchRow('recommendPeople', '推荐可能认识的人', '', fanState.recommendPeople)}
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">账号设置</h2>
    <div class="fan-settings-card">
      <button type="button" class="fan-setting-row fan-setting-row--link" data-act="identity">
        <span class="fan-setting-row__main"><span class="fan-setting-row__label">身份管理</span></span>
        <span class="fan-setting-row__value fan-setting-identity">
          <span class="fan-setting-identity__avatar">${fanAvatar(fanUserName, fanAvatarSeed, 20)}</span>
          <span>${fanEscapeHtml(fanUserName)}</span>
          ${fanSvgOf('chevronRight')}
        </span>
      </button>
      ${fanLinkRow('账号注销')}
      ${fanLinkRow('账号与安全', '管理账号安全，修改账号密码等')}
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">隐私设置</h2>
    <div class="fan-settings-card">
      ${fanLinkRow('隐私')}
      ${fanLinkRow('已收集个人信息清单')}
      ${fanLinkRow('与第三方共享个人信息清单')}
    </div>
  </section>

  <section class="fan-settings-section">
    <h2 class="fan-settings-section__title">关于与帮助</h2>
    <div class="fan-settings-card">
      ${fanLinkRow('去评价')}
      ${fanSwitchRow('bugFeedback', '摇一摇，截屏反馈 Bug', '', fanState.bugFeedback)}
      ${fanLinkRow('存储空间管理', '', '12.4 MB')}
      ${fanLinkRow('用户体验调研')}
      ${fanLinkRow('检查更新', '当前版本：v1.0.0')}
      ${fanLinkRow('订阅管理')}
      ${fanLinkRow('关于知乎')}
    </div>
  </section>

  <button type="button" class="fan-settings-logout" data-act="logout">退出我的账号</button>
  <p class="fan-settings-copyright">© 2011–2026 zhihu.com<br>All rights reserved.</p>`;

/* ---------- 开关持久化 ---------- */
main.querySelectorAll('[data-setting]').forEach((input) => {
  input.addEventListener('change', () => {
    fanState[input.dataset.setting] = input.checked;
    fanStorage.set('fan_settings', fanState);
  });
});

/* ---------- 行操作 ---------- */
main.addEventListener('click', async (e) => {
  if (e.target.closest('[data-setting]')) return;

  const logout = e.target.closest('[data-act="logout"]');
  if (logout) {
    const ok = await fanShowModal({
      title: '退出登录',
      content: '<p style="font-size:13.5px;line-height:1.7;color:var(--fan-text-2)">退出后将回到登录页，确定退出当前账号吗？</p>',
      confirmText: '退出',
    });
    if (ok) {
      fanStorage.remove('fan_user');
      fanShowToast('已退出账号', { type: 'success' });
      window.setTimeout(() => { location.href = 'login.html'; }, 500);
    }
    return;
  }

  if (e.target.closest('[data-act="identity"]')) {
    fanShowToast(`当前身份：${fanUserName}`);
    return;
  }

  const row = e.target.closest('[data-act="row-tip"]');
  if (row) {
    const label = row.dataset.label || '该功能';
    if (label === '检查更新') {
      fanShowToast('当前已是最新版本 v1.0.0', { type: 'success' });
    } else if (label === '存储空间管理') {
      fanShowToast('当前缓存占用 12.4 MB');
    } else if (label === '关于知乎') {
      fanShowModal({
        title: '关于彧',
        content: '<p style="font-size:13.5px;line-height:1.8;color:var(--fan-text-2)">彧（yù）是「高级网页设计 I」课程的仿知乎移动端知识问答社区项目。<br>开发者：樊博 · 24002120314</p>',
        confirmText: '知道了',
      });
    } else {
      fanShowToast(`${label}（演示入口）`);
    }
  }
});
