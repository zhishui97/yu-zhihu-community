/* 24002120314 樊博 · 2026-12-02 · 知乎暗色一比一还原 */
/* ============================================================
   彧（yù）· 公共组件库
   内联 SVG 图标 / SVG 头像 / 页面骨架（头部 + 底部导航）/
   Toast / 模态框 / 点赞动画 / 评论展开 / 富文本折叠 / 返回顶部
   ============================================================ */

import {
  fanStorage,
  fanGetTheme,
  fanApplyTheme,
  fanFormatNumber,
  fanFormatTime,
  fanEscapeHtml,
  fanThrottle,
  fanCopyText,
} from './utils.js';

/* ============================================================
   一、内联 SVG 图标库（24×24 描边风格，全部本地化零请求）
   ============================================================ */
const ICONS = {
  home: '<path d="M3 10.2 12 3l9 7.2"/><path d="M5.4 9.3V20a1 1 0 0 0 1 1h11.2a1 1 0 0 0 1-1V9.3"/><path d="M9.8 21v-6.2h4.4V21"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-1.9 5.7-5.7 1.9 1.9-5.7z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bell: '<path d="M18 8.6a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  user: '<path d="M20 21v-1.8a4.2 4.2 0 0 0-4.2-4.2H8.2A4.2 4.2 0 0 0 4 19.2V21"/><circle cx="12" cy="7.6" r="3.6"/>',
  search: '<circle cx="11" cy="11" r="7.2"/><path d="m21 21-4.4-4.4"/>',
  chevronLeft: '<path d="m14.5 6-6 6 6 6"/>',
  chevronRight: '<path d="m9.5 6 6 6-6 6"/>',
  chevronDown: '<path d="m6 9.5 6 6 6-6"/>',
  chevronUp: '<path d="m6 14.5 6-6 6 6"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m5.5 11.5 6.5-6.5 6.5 6.5"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m5.5 12.5 6.5 6.5 6.5-6.5"/>',
  heart: '<path d="M20.8 4.7a5.4 5.4 0 0 0-7.7 0L12 5.8l-1.1-1.1a5.4 5.4 0 0 0-7.7 7.7l1.1 1.1L12 21.2l7.7-7.7 1.1-1.1a5.4 5.4 0 0 0 0-7.7z"/>',
  heartFill: '<path fill="currentColor" d="M20.8 4.7a5.4 5.4 0 0 0-7.7 0L12 5.8l-1.1-1.1a5.4 5.4 0 0 0-7.7 7.7l1.1 1.1L12 21.2l7.7-7.7 1.1-1.1a5.4 5.4 0 0 0 0-7.7z"/>',
  comment: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  share: '<circle cx="18" cy="5.2" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.8" r="2.6"/><path d="m8.4 13.3 7.2 4.2M15.6 6.5l-7.2 4.2"/>',
  eye: '<path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/>',
  more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  moon: '<path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a7 7 0 0 0 11.1 11.1z"/>',
  settings: '<path d="M19.43 12.98c.04-.32.07-.65.07-.98s-.02-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.37-.31-.6-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98L14.5 2.42c-.05-.23-.25-.42-.5-.42h-4c-.25 0-.46.19-.5.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.48 0-.6.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.08.66-.08.98s.03.66.08.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.37.31.6.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.48 0 .6-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/>',
  edit: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  bookmark: '<path d="M19 21l-7-4.8L5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2.4"/>',
  trash: '<path d="M3 6.5h18"/><path d="M8.5 6.5V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5"/><path d="m18.8 6.5-.9 12.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5.2 6.5"/><path d="M10 11v5.5M14 11v5.5"/>',
  check: '<path d="m4.5 12.5 5 5L19.5 6.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  shield: '<path d="M12 21.5s7.5-3.6 7.5-9.7V5.7L12 2.5 4.5 5.7v6.1c0 6.1 7.5 9.7 7.5 9.7z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.5"/>',
  star: '<path d="m12 2.8 2.9 5.9 6.6.9-4.8 4.6 1.1 6.5L12 17.5l-5.8 3.2 1.1-6.5-4.8-4.6 6.6-.9z"/>',
  fire: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5-2-1.6-3.5-4-4-6.5-.5 2.5-2 4.9-4 6.5-2 1.6-3 3.5-3 5.5a7 7 0 0 0 7 7z"/>',
  trendingUp: '<path d="m22.5 7-8.8 8.8-5-5L1.5 18"/><path d="M16.5 7h6v6"/>',
  trendingDown: '<path d="M22.5 18l-8.8-8.8-5 5L1.5 6"/><path d="M16.5 18h6v-6"/>',
  minus: '<path d="M5 12h14"/>',
  sparkle: '<path d="M12 3.2l1.9 5.5 5.5 1.9-5.5 1.9L12 18l-1.9-5.5-5.5-1.9 5.5-1.9z"/><path d="M19 3.5v3M17.5 5h3"/>',
  send: '<path d="M21.5 2.5 10.8 13.2"/><path d="m21.5 2.5-6.9 19-3.8-8.3-8.3-3.8z"/>',
  inbox: '<path d="M21.5 12.5H17l-2 2.8H9l-2-2.8H2.5"/><path d="M5.2 5.6 2.5 12v6a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2v-6l-2.7-6.4a2 2 0 0 0-1.8-1.1H7a2 2 0 0 0-1.8 1.1z"/>',
  refresh: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10"/><path d="M20.5 15a9 9 0 0 1-14.9 3.4L1 14"/>',
  logout: '<path d="M9 21H5.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2H9"/><path d="m15.5 16.5 5-4.5-5-4.5"/><path d="M20.5 12H9.5"/>',
  camera: '<path d="M21.5 18.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2h4l2-2.5h5l2 2.5h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="12.5" r="3.5"/>',
  users: '<path d="M16.5 21v-1.8a3.9 3.9 0 0 0-3.9-3.9H5.9A3.9 3.9 0 0 0 2 19.2V21"/><circle cx="9.2" cy="7.5" r="3.7"/><path d="M22 21v-1.8a3.9 3.9 0 0 0-2.9-3.8"/><path d="M15.5 3.9a3.7 3.7 0 0 1 0 7.2"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01"/><path d="M12 11.5V16"/>',
  award: '<circle cx="12" cy="8.5" r="5.5"/><path d="m8.5 13.2-1.2 8 4.7-2.8 4.7 2.8-1.2-8"/>',
  diamond: '<path d="M7 3.5h10l4.5 6L12 20.5 2.5 9.5z"/><path d="M2.5 9.5h19"/><path d="M12 20.5 8.5 9.5M12 20.5l3.5-11"/>',
  code: '<path d="m8.5 8-4.5 4 4.5 4M15.5 8l4.5 4-4.5 4M13.5 5l-3 14"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  briefcase: '<rect x="2.5" y="7.5" width="19" height="13" rx="2.5"/><path d="M16 7.5V5.5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2.5 13h19"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14.5 14.5 0 0 1 0 18M12 3a14.5 14.5 0 0 0 0 18"/>',
  coffee: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><path d="M6 1v3M10 1v3M14 1v3"/>',
  gamepad: '<path d="M6.5 7.5h11a4.5 4.5 0 0 1 4.5 4.5v0a4.5 4.5 0 0 1-4.5 4.5h-11a4.5 4.5 0 0 1-4.5-4.5v0a4.5 4.5 0 0 1 4.5-4.5z"/><path d="M8 11v2M7 12h2M15.5 10.8h.01M17.8 13.1h.01"/>',
  activity: '<path d="M22 12h-4l-3 8-6-16-3 8H2"/>',
  science: '<path d="M9.5 3h5"/><path d="M10.5 3v5.5L4.8 17.4A2 2 0 0 0 6.6 20.5h10.8a2 2 0 0 0 1.8-3.1L13.5 8.5V3"/><path d="M7.5 14.5h9"/>',
  smartphone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',

  /* ---------- 知乎暗色页面新增图标 ---------- */
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  foxFace: '<path fill="currentColor" stroke="none" d="M4 4.6l3.6 2.1h8.8L20 4.6v8.1c0 4.3-3.6 7.5-8 7.5s-8-3.2-8-7.5z"/><circle cx="9.3" cy="12.4" r="1.5" fill="var(--fan-nav-bg, #1a1b1f)" stroke="none"/><circle cx="14.7" cy="12.4" r="1.5" fill="var(--fan-nav-bg, #1a1b1f)" stroke="none"/>',
  messageSquare: '<rect x="3" y="4" width="18" height="16" rx="5"/><circle cx="8.6" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="15.4" cy="12" r="1.25" fill="currentColor" stroke="none"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1.6"/><path d="M5 9v8.4A2.6 2.6 0 0 0 7.6 20h8.8a2.6 2.6 0 0 0 2.6-2.6V9"/><path d="M10 13h4"/>',
  smilePlus: '<circle cx="11" cy="12" r="8"/><path d="M7.7 9.7h.01M14.3 9.7h.01"/><path d="M8 14.3c.9 1.1 2 1.7 3.4 1.7s2.5-.6 3.4-1.7"/><path d="M19.5 3.5v4M17.5 5.5h4"/>',
  upTriangle: '<path d="M12 4.5 3.8 19.5h16.4z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.8" cy="9.8" r="1.7"/><path d="m21 15-4.6-4.6L6.8 20"/>',
  hash: '<path d="M9.5 3 7 21M17 3l-2.5 18M4 9h16M3 15h16"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.4 7.5"/>',
  magic: '<path d="m4 20 9.5-9.5"/><path d="m14 4 .9 2.1L17 7l-2.1.9L14 10l-.9-2.1L11 7l2.1-.9z"/><path d="m19 12 .7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>',
  location: '<path d="M20 10c0 5.4-8 12-8 12S4 15.4 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.7"/>',
  poll: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  bookOpen: '<path d="M12 6.5C10 4.8 7.5 4 4.5 4v14c3 0 5.5.8 7.5 2.5 2-1.7 4.5-2.5 7.5-2.5V4c-3 0-5.5.8-7.5 2.5z"/><path d="M12 6.5v14"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  crown: '<path d="m3 8 4.2 3L12 4l4.8 7L21 8l-2.1 10H5.1z"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9.5 12h5M9.5 16h5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.7-1.3 1.5-1.5 2.5h-4c-.2-1-.7-1.8-1.5-2.5z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M2.5 9h19v4h-19zM12 9v11"/><path d="M12 9C10 9 7.5 8 7.5 5.5A2.5 2.5 0 0 1 12 4a2.5 2.5 0 0 1 4.5 1.5C16.5 8 14 9 12 9z"/>',
  headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 1-1 1.7v.5"/><path d="M12 17h.01"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M8 8h7M8 12h7M8 16h4"/>',
  sparklePlus: '<path d="M12 3.2l1.9 5.5 5.5 1.9-5.5 1.9L12 18l-1.9-5.5-5.5-1.9 5.5-1.9z"/><path d="M19 3.5v3M17.5 5h3"/>',
  sunSmall: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  sailboat: '<path d="M4.5 17 12 3.5 19.5 17z"/><path d="M3 20.5h18"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.2 9.6h.01M15.8 9.6h.01"/><path d="M8.3 14.2c.9 1.2 2.2 1.8 3.7 1.8s2.8-.6 3.7-1.8"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  bellOff: '<path d="M18 8.6a6 6 0 0 0-9.4-5M6 9v-.4c0-.6.1-1.2.3-1.7M18 14.6c0 2.8 1.1 4.6 2 5.4H6"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/><path d="m3 3 18 18"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  arrowRight: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
};

/** 将图标名渲染为完整的内联 SVG（始终带 fan-icon，避免无尺寸 SVG 撑破布局） */
export function fanSvgOf(name, cls = '') {
  const classes = `fan-icon${cls ? ` ${cls}` : ''}`;
  return `<svg class="${classes}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/* ============================================================
   二、SVG 渐变字头像（8 套低饱和渐变配色，确定性生成）
   ============================================================ */
const AVATAR_PALETTES = [
  ['#5b7cfa', '#8a5cf6'],
  ['#ff9a62', '#ff5d73'],
  ['#3ec9a7', '#2ea6f2'],
  ['#f6b94b', '#f57b4a'],
  ['#7a5cf6', '#d94fd8'],
  ['#4d8bfe', '#38d1c4'],
  ['#f05b8f', '#8a5cf6'],
  ['#2ea6f2', '#7a5cf6'],
];

/** 生成 SVG 头像：渐变圆角方块 + 姓名首字 */
export function fanAvatar(name = '彧', seed = 0, size = 40, cls = '') {
  const safeName = String(name || '彧').trim();
  const char = safeName.charAt(0);
  const idx = Math.abs(seed + char.charCodeAt(0) * 7) % AVATAR_PALETTES.length;
  const [c1, c2] = AVATAR_PALETTES[idx];
  const gid = `fanGrad${idx}`;
  const fontSize = Math.round(size * 0.42);
  return `<svg class="fan-avatar ${cls}" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient></defs>
    <rect width="48" height="48" rx="14" fill="url(#${gid})"/>
    <text x="24" y="24" dominant-baseline="central" text-anchor="middle" font-size="${fontSize}" font-family="inherit" font-weight="600" fill="rgba(255,255,255,0.96)">${fanEscapeHtml(char)}</text>
  </svg>`;
}

/* ============================================================
   三、页面骨架：头部 + 底部导航 + 全局事件委托
   ============================================================ */
const NAV_ITEMS = [
  { key: 'index', href: 'index.html', label: '首页', icon: 'home' },
  { key: 'ai', href: 'ai.html', label: '看山', icon: 'foxFace' },
  { key: 'publish', href: 'publish.html', center: true },
  { key: 'notification', href: 'notification.html', label: '消息', icon: 'messageSquare', dot: true },
  { key: 'mine', href: 'mine.html', label: '我的', avatar: true },
];

/** 当前用户头像（我的页与底栏保持一致） */
export function fanMeAvatarURL() {
  const profile = fanStorage.get('fan_profile', {}) || {};
  return profile.avatarUrl || 'images/avatars/me.svg';
}

/** 构建底部导航 HTML */
function buildNav(active) {
  const unread = fanStorage.get('fan_unread', 3);
  return NAV_ITEMS.map((it) => {
    const activeCls = it.key === active ? ' is-active' : '';
    const dot = it.dot && unread > 0 ? '<span class="fan-nav__dot" aria-hidden="true"></span>' : '';
    if (it.center) {
      return `<a class="fan-nav__item fan-nav__item--center${activeCls}" href="${it.href}" aria-label="发布">
        <span class="fan-nav__center">${fanSvgOf('plus', 'fan-nav__center-icon')}</span>
      </a>`;
    }
    const icon = it.avatar
      ? `<img class="fan-nav__avatar" src="${fanMeAvatarURL()}" alt="" width="24" height="24">`
      : `<span class="fan-nav__icon">${fanSvgOf(it.icon)}</span>`;
    return `<a class="fan-nav__item${activeCls}" href="${it.href}" aria-label="${it.label}">
      ${icon}
      <span class="fan-nav__label">${it.label}</span>${dot}
    </a>`;
  }).join('');
}

/** 更新消息红点（截图只显示红点，不显示数字） */
export function fanUpdateNavBadge(count) {
  fanStorage.set('fan_unread', count);
  const item = document.querySelector('.fan-nav [href="notification.html"]');
  if (!item) return;
  const dot = item.querySelector('.fan-nav__dot');
  if (count > 0 && !dot) item.insertAdjacentHTML('beforeend', '<span class="fan-nav__dot" aria-hidden="true"></span>');
  if (count <= 0 && dot) dot.remove();
}

/** 返回上一页（跨域或直接打开时兜底回首页） */
function goBack() {
  const ref = document.referrer;
  if (ref && ref.startsWith(location.origin)) history.back();
  else location.href = 'index.html';
}

/* 头部点击委托：返回 / 跳转 / 夜间模式快捷切换 */
function handleHeaderClick(e) {
  if (e.target.closest('[data-back]')) {
    goBack();
    return;
  }
  const themeBtn = e.target.closest('[data-toggle-theme]');
  if (themeBtn) {
    const next = fanGetTheme() === 'dark' ? 'light' : 'dark';
    fanApplyTheme(next);
    themeBtn.innerHTML = fanSvgOf(next === 'dark' ? 'sun' : 'moon');
    themeBtn.setAttribute('aria-label', next === 'dark' ? '切换到日间模式' : '切换到夜间模式');
    fanShowToast(next === 'dark' ? '已切换到夜间模式' : '已切换到日间模式', { type: 'info' });
    return;
  }
  const goto = e.target.closest('[data-goto]');
  if (goto) location.href = goto.dataset.goto;
}

/* 主体点击委托：data-goto 跳转（排除表单与点赞/分享按钮） */
function handleMainClick(e) {
  if (e.target.closest('input, textarea, select, a, [data-act]')) return;
  const goto = e.target.closest('[data-goto]');
  if (goto) location.href = goto.dataset.goto;
}

/* 主体键盘委托：可聚焦的 data-goto 元素支持回车 */
function handleMainKeydown(e) {
  if (e.key !== 'Enter') return;
  const el = e.target.closest('[data-goto]');
  if (!el || el.tagName === 'A' || el.tagName === 'BUTTON') return;
  e.preventDefault();
  location.href = el.dataset.goto;
}

/**
 * 初始化页面骨架（头部 + 底部导航）
 * @param {object} opts
 *   title       头部标题
 *   back        是否显示返回按钮
 *   header      是否显示头部（false 隐藏）
 *   headerRight 头部右侧 HTML
 *   headerCustom 自定义头部整体 HTML（优先级最高）
 *   nav         是否显示底部导航
 *   navActive   底部导航高亮项 key
 */
export function fanInitPage({
  title = '',
  back = false,
  header = true,
  headerRight = '',
  headerCustom = '',
  nav = true,
  navActive = '',
} = {}) {
  const headerEl = document.getElementById('fan-header');
  const navEl = document.getElementById('fan-nav');
  const mainEl = document.getElementById('fan-main');

  if (headerEl) {
    if (!header) {
      headerEl.hidden = true;
    } else if (headerCustom) {
      headerEl.innerHTML = headerCustom;
    } else {
      headerEl.innerHTML = `
        <div class="fan-header__inner">
          ${back ? `<button type="button" class="fan-header__back" data-back aria-label="返回上一页">${fanSvgOf('chevronLeft')}</button>` : ''}
          <h1 class="fan-header__title">${title}</h1>
          <div class="fan-header__right">${headerRight}</div>
        </div>`;
    }
    headerEl.addEventListener('click', handleHeaderClick);
  }
  if (navEl) {
    if (!nav) navEl.hidden = true;
    else navEl.innerHTML = buildNav(navActive);
  }
  if (mainEl) {
    mainEl.classList.toggle('fan-main--no-nav', !nav);
    mainEl.addEventListener('click', handleMainClick);
    mainEl.addEventListener('keydown', handleMainKeydown);
  }
  return { main: mainEl, header: headerEl };
}

/* ============================================================
   三·五、侧边抽屉（首页 / 看山共用）
   ============================================================ */
export function fanMountDrawer() {
  const drawer = document.createElement('div');
  drawer.className = 'fan-drawer';
  drawer.hidden = true;
  drawer.innerHTML = `
    <div class="fan-drawer__mask" data-drawer-close></div>
    <aside class="fan-drawer__panel" aria-label="侧边菜单">
      <p class="fan-drawer__brand">彧</p>
      <p class="fan-drawer__sub">有问题，就会有答案</p>
      <nav class="fan-drawer__nav">
        <a class="fan-drawer__item" href="index.html">${fanSvgOf('home')}首页</a>
        <a class="fan-drawer__item" href="explore.html">${fanSvgOf('compass')}发现</a>
        <a class="fan-drawer__item" href="search.html">${fanSvgOf('search')}搜索</a>
        <a class="fan-drawer__item" href="notification.html">${fanSvgOf('messageSquare')}消息</a>
        <a class="fan-drawer__item" href="mine.html">${fanSvgOf('user')}我的</a>
        <a class="fan-drawer__item" href="settings.html">${fanSvgOf('settings')}设置</a>
      </nav>
    </aside>`;
  document.body.appendChild(drawer);

  let open = false;
  const toggle = (next) => {
    const shouldOpen = typeof next === 'boolean' ? next : !open;
    if (shouldOpen === open) return;
    open = shouldOpen;
    if (open) {
      drawer.hidden = false;
      requestAnimationFrame(() => drawer.classList.add('is-open'));
    } else {
      drawer.classList.remove('is-open');
      setTimeout(() => { if (!open) drawer.hidden = true; }, 280);
    }
  };
  drawer.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer-close]') || e.target.closest('a')) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggle(false);
  });
  return toggle;
}

/* ============================================================
   四、Toast 轻提示
   ============================================================ */
const TOAST_ICONS = {
  success: fanSvgOf('check'),
  error: fanSvgOf('close'),
  info: fanSvgOf('info'),
};

export function fanShowToast(message, { type = 'info', duration = 2400 } = {}) {
  const root = document.getElementById('fan-toast-root');
  if (!root) return;
  const toast = document.createElement('div');
  toast.className = `fan-toast fan-toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span class="fan-toast__icon">${TOAST_ICONS[type] || ''}</span><span class="fan-toast__text">${fanEscapeHtml(message)}</span>`;
  root.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('is-show'));
  while (root.children.length > 3) root.firstChild.remove();
  setTimeout(() => {
    toast.classList.remove('is-show');
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

/* ============================================================
   五、模态框（Promise 风格，Esc / 点击遮罩取消）
   ============================================================ */
export function fanShowModal({
  title = '提示',
  content = '',
  confirmText = '确定',
  cancelText = '取消',
  danger = false,
  showCancel = true,
} = {}) {
  return new Promise((resolve) => {
    const root = document.getElementById('fan-modal-root');
    const overlay = document.createElement('div');
    overlay.className = 'fan-modal-overlay';
    overlay.innerHTML = `
      <div class="fan-modal" role="dialog" aria-modal="true" aria-label="${fanEscapeHtml(title)}">
        <h3 class="fan-modal__title">${fanEscapeHtml(title)}</h3>
        <div class="fan-modal__body">${content}</div>
        <div class="fan-modal__actions">
          ${showCancel ? `<button type="button" class="fan-btn fan-btn--ghost" data-act="cancel">${fanEscapeHtml(cancelText)}</button>` : ''}
          <button type="button" class="fan-btn ${danger ? 'fan-btn--danger' : 'fan-btn--primary'}" data-act="confirm">${fanEscapeHtml(confirmText)}</button>
        </div>
      </div>`;
    const close = (val) => {
      overlay.classList.add('is-leaving');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => overlay.remove(), 200);
      resolve(val);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        close(false);
        return;
      }
      const btn = e.target.closest('[data-act]');
      if (btn) close(btn.dataset.act === 'confirm');
    });
    document.addEventListener('keydown', onKey);
    root.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('is-show'));
    overlay.querySelector('[data-act="confirm"]').focus();
  });
}

/* ============================================================
   六、点赞动画（含粒子迸发）
   ============================================================ */
function spawnParticles(anchor) {
  if (!anchor) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = anchor.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const colors = ['#ff5d73', '#ff9a62', '#ffb35b'];
  const count = 8;
  for (let i = 0; i < count; i++) {
    const particle = document.createElement('span');
    particle.className = 'fan-particle';
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 22 + Math.random() * 16;
    particle.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    particle.style.setProperty('--dy', `${Math.sin(angle) * dist - 12}px`);
    particle.style.background = colors[i % colors.length];
    particle.style.left = `${cx}px`;
    particle.style.top = `${cy}px`;
    document.body.appendChild(particle);
    particle.addEventListener('animationend', () => particle.remove());
    setTimeout(() => particle.remove(), 900);
  }
}

function animateLike(btn, onChange) {
  const liked = btn.dataset.liked === '1';
  const count = parseInt(btn.dataset.count, 10) || 0;
  const next = !liked;
  const newCount = count + (next ? 1 : -1);
  btn.dataset.liked = next ? '1' : '0';
  btn.dataset.count = String(newCount);
  btn.classList.toggle('is-liked', next);
  btn.setAttribute('aria-pressed', String(next));
  const iconEl = btn.querySelector('[data-like-icon]');
  if (iconEl) iconEl.innerHTML = fanSvgOf(next ? 'heartFill' : 'heart');
  const countEl = btn.querySelector('[data-like-count]');
  if (countEl) countEl.textContent = fanFormatNumber(newCount);
  // 弹跳动画（移除后强制回流以重新触发）
  btn.classList.remove('fan-act--pop');
  void btn.offsetWidth;
  btn.classList.add('fan-act--pop');
  if (next) spawnParticles(iconEl || btn);
  if (onChange) onChange(next, btn);
}

/** 在容器上委托点赞事件 */
export function fanBindLike(container, onChange) {
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act="like"]');
    if (!btn) return;
    e.preventDefault();
    animateLike(btn, onChange);
  });
}

/* 分享委托：复制当前页面链接 */
export function fanBindShare(container) {
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act="share"]');
    if (!btn) return;
    const card = btn.closest('[data-id]');
    const id = card ? card.dataset.id : '';
    const link = `${location.origin}${location.pathname}${id ? `?id=${id}` : ''}`;
    fanCopyText(link).then(() => fanShowToast('链接已复制，快去分享吧', { type: 'success' }));
  });
}

/* ============================================================
   七、评论渲染 + 展开/折叠 + 添加评论
   ============================================================ */
export function fanRenderComments(comments = []) {
  if (!comments.length) {
    return `<div class="fan-comments is-empty"><p class="fan-comments__empty-text">还没有评论，来抢沙发～</p></div>`;
  }
  const items = comments
    .map((c, i) => `
      <div class="fan-comment${i >= 2 ? ' fan-comment--more' : ''}" style="animation-delay:${i * 40}ms">
        <p class="fan-comment__meta"><b>${fanEscapeHtml(c.name)}</b><span>${fanFormatTime(c.time)}</span></p>
        <p class="fan-comment__text">${fanEscapeHtml(c.text)}</p>
      </div>`)
    .join('');
  const foldBtn = comments.length > 2
    ? `<button type="button" class="fan-comment-more" data-comments-toggle aria-expanded="false">
        <span data-comments-toggle-text>展开全部 ${comments.length} 条评论</span>${fanSvgOf('chevronDown', 'fan-comment-more__icon')}
      </button>`
    : '';
  return `<div class="fan-comments">${items}${foldBtn}</div>`;
}

/** 评论交互委托：展开/收起 + 发表评论 */
export function fanBindComments(container) {
  container.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-comments-toggle]');
    if (!toggle) return;
    const wrap = toggle.closest('.fan-comments');
    const open = wrap.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    const textEl = toggle.querySelector('[data-comments-toggle-text]');
    if (textEl) {
      textEl.textContent = open
        ? '收起评论'
        : `展开全部 ${wrap.querySelectorAll('.fan-comment').length} 条评论`;
    }
  });
  container.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const input = e.target.closest('[data-comment-input]');
    if (!input) return;
    e.preventDefault();
    submitComment(input);
  });
  container.addEventListener('click', (e) => {
    const send = e.target.closest('[data-comment-send]');
    if (!send) return;
    const form = send.closest('.fan-comment-form');
    const input = form ? form.querySelector('[data-comment-input]') : null;
    if (input) submitComment(input);
  });
}

function submitComment(input) {
  const text = input.value.trim();
  if (!text) {
    fanShowToast('评论内容不能为空', { type: 'error' });
    return;
  }
  const listWrap = input.closest('.fan-comment-form').parentElement.querySelector('.fan-comments');
  if (!listWrap) return;
  if (listWrap.classList.contains('is-empty')) {
    listWrap.classList.remove('is-empty');
    listWrap.innerHTML = '';
  }
  const me = fanStorage.get('fan_user', { name: '我' });
  const item = document.createElement('div');
  item.className = 'fan-comment fan-comment--new';
  item.innerHTML = `<p class="fan-comment__meta"><b>${fanEscapeHtml(me.name || '我')}</b><span>刚刚</span></p><p class="fan-comment__text">${fanEscapeHtml(text)}</p>`;
  listWrap.insertBefore(item, listWrap.querySelector('[data-comments-toggle]'));
  input.value = '';
  fanShowToast('评论成功', { type: 'success' });
}

/* ============================================================
   八、富文本展开 / 折叠（超出 maxHeight 自动折叠）
   ============================================================ */
export function fanBindRichFold(container, maxHeight = 200) {
  container.querySelectorAll('.fan-rich-wrap').forEach((wrap) => {
    const rich = wrap.querySelector('.fan-rich');
    if (!rich) return;
    const btn = wrap.querySelector('[data-fold]');
    if (rich.scrollHeight <= maxHeight + 10) {
      wrap.classList.remove('is-folded');
      if (btn) btn.remove();
      return;
    }
    wrap.classList.add('is-folded');
    if (btn) btn.hidden = false;
  });
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fold]');
    if (!btn) return;
    const wrap = btn.closest('.fan-rich-wrap');
    const folded = wrap.classList.toggle('is-folded');
    btn.classList.toggle('is-open', !folded);
    const textEl = btn.querySelector('[data-fold-text]');
    if (textEl) textEl.textContent = folded ? '展开全文' : '收起';
  });
}

/* ============================================================
   九、状态组件：空状态 / 错误状态 / 加载中 / 列表到底
   ============================================================ */
const EMPTY_SVG = `<svg viewBox="0 0 120 90" fill="none" class="fan-empty__svg" aria-hidden="true">
  <circle cx="60" cy="42" r="26" stroke="var(--fan-border)" stroke-width="2"/>
  <path d="M60 30v24M48 42h24" stroke="var(--fan-border)" stroke-width="2" stroke-linecap="round"/>
  <circle cx="60" cy="42" r="34" stroke="var(--fan-divider)" stroke-width="1.5" stroke-dasharray="3 6"/>
  <path d="M20 74c8-10 16-10 24 0s16 10 24 0 16-10 24 0" stroke="var(--fan-border)" stroke-width="2" stroke-linecap="round"/>
  <circle cx="98" cy="18" r="4" fill="var(--fan-primary-soft)"/>
  <circle cx="20" cy="22" r="3" fill="var(--fan-border)"/>
  <path d="M96 38l1.6 3.4 3.4 1.6-3.4 1.6L96 48l-1.6-3.4L91 43l3.4-1.6z" fill="var(--fan-primary)"/>
</svg>`;

const ERROR_SVG = `<svg viewBox="0 0 120 90" fill="none" class="fan-empty__svg" aria-hidden="true">
  <path d="M30 62a14 14 0 0 1-3-27.7A20 20 0 0 1 66 28a17 17 0 0 1 30 12" stroke="var(--fan-border)" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M20 62h54" stroke="var(--fan-border)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 5"/>
  <circle cx="88" cy="68" r="9" stroke="var(--fan-danger)" stroke-width="2.5"/>
  <path d="m84.8 64.8 6.4 6.4M91.2 64.8l-6.4 6.4" stroke="var(--fan-danger)" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

export function fanRenderEmpty({ title = '这里空空如也', desc = '', actionHTML = '' } = {}) {
  const el = document.createElement('div');
  el.className = 'fan-empty';
  el.innerHTML = `
    ${EMPTY_SVG}
    <p class="fan-empty__title">${fanEscapeHtml(title)}</p>
    ${desc ? `<p class="fan-empty__desc">${fanEscapeHtml(desc)}</p>` : ''}
    ${actionHTML ? `<div class="fan-empty__action">${actionHTML}</div>` : ''}`;
  return el;
}

export function fanRenderError(message = '数据加载失败', onRetry = null) {
  const el = document.createElement('div');
  el.className = 'fan-empty fan-error';
  el.innerHTML = `
    ${ERROR_SVG}
    <p class="fan-empty__title">${fanEscapeHtml(message)}</p>
    <p class="fan-empty__desc">请确认已通过本地服务器打开页面（如 Live Server 或 python -m http.server），并检查 data/ 目录下的 Mock 数据</p>
    ${onRetry ? '<div class="fan-empty__action"><button type="button" class="fan-btn fan-btn--soft" data-retry>重新加载</button></div>' : ''}`;
  if (onRetry) el.querySelector('[data-retry]').addEventListener('click', onRetry);
  return el;
}

export function fanRenderLoading(text = '正在加载…') {
  const el = document.createElement('div');
  el.className = 'fan-loading';
  el.innerHTML = `<svg class="fan-spinner" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="14 44"/></svg><span>${fanEscapeHtml(text)}</span>`;
  return el;
}

export function fanRenderListEnd(text = '已经到底啦') {
  const el = document.createElement('div');
  el.className = 'fan-list-end';
  el.innerHTML = `<span></span>${fanEscapeHtml(text)}<span></span>`;
  return el;
}

/* ============================================================
   十、返回顶部
   ============================================================ */
export function fanMountBackTop({ noNav = false } = {}) {
  if (document.querySelector('.fan-backtop')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `fan-backtop${noNav ? ' fan-backtop--no-nav' : ''}`;
  btn.setAttribute('aria-label', '返回顶部');
  btn.setAttribute('aria-hidden', 'true');
  btn.innerHTML = fanSvgOf('arrowUp', 'fan-icon');
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  const toggle = fanThrottle(() => {
    const show = window.scrollY > 480;
    btn.classList.toggle('is-visible', show);
    btn.setAttribute('aria-hidden', String(!show));
  }, 120);
  window.addEventListener('scroll', toggle, { passive: true });
  toggle();
  document.body.appendChild(btn);
}
