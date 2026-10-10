/* ============================================================
   彧（yù）· 工具函数集合
   防抖节流 / 格式化 / localStorage 封装 / 主题管理 / 剪贴板等
   ============================================================ */

/** 延迟指定毫秒数（配合 async/await 使用） */
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** 防抖：事件停止触发 wait 毫秒后才执行（搜索实时过滤等场景） */
export function debounce(fn, wait = 200) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

/** 节流：每 wait 毫秒内最多执行一次（滚动监听等场景） */
export function throttle(fn, wait = 120) {
  let last = 0;
  let timer = null;
  return function (...args) {
    const now = Date.now();
    const remain = wait - (now - last);
    if (remain <= 0) {
      last = now;
      fn.apply(this, args);
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now();
        timer = null;
        fn.apply(this, args);
      }, remain);
    }
  };
}

/** 数字格式化：12345 → 1.2万 */
export function formatNumber(num) {
  const n = Number(num) || 0;
  if (n >= 10000) {
    const v = (n / 10000).toFixed(1);
    return `${v.endsWith('.0') ? v.slice(0, -2) : v}万`;
  }
  return String(n);
}

/** 相对时间格式化：刚刚 / N 分钟前 / N 小时前 / 昨天 / N 天前 / 具体日期 */
export function formatTime(time) {
  if (!time) return '';
  const date = new Date(time);
  if (Number.isNaN(date.getTime())) return String(time);
  const diff = Date.now() - date.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return '刚刚';
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`;
  if (date.getDate() === new Date().getDate() && diff < day) {
    return `${Math.floor(diff / hour)} 小时前`;
  }
  if (diff < 2 * day) return '昨天';
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y === new Date().getFullYear() ? `${m}-${d}` : `${y}-${m}-${d}`;
}

/** HTML 转义，防止 XSS（所有用户内容渲染前必须经过此函数） */
export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

/** 转义正则特殊字符（搜索关键词高亮用） */
export function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 生成短随机 ID */
export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** localStorage 封装：自动 JSON 序列化 + 异常兜底 */
export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* 隐私模式或存储已满时静默失败 */
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

const THEME_KEY = 'fan_theme';

/** 获取当前主题：优先用户手动选择，其次跟随系统 prefers-color-scheme */
export function getTheme() {
  const saved = storage.get(THEME_KEY, null);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/** 应用主题：切换 CSS 变量 + localStorage 持久化 + 同步浏览器地址栏颜色 */
export function applyTheme(theme) {
  const t = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
  storage.set(THEME_KEY, t);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'dark' ? '#0f1116' : '#f4f5f8');
}

/** 读取 URL 查询参数 */
export function getQueryParam(key) {
  return new URLSearchParams(location.search).get(key);
}

/** 复制文本到剪贴板（带 execCommand 降级方案） */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error('clipboard api unavailable');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      /* ignore */
    }
    ta.remove();
    return ok;
  }
}
