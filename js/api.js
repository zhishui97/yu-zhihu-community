/* ============================================================
   彧（yù）· 接口封装层
   统一 fetch 本地 Mock JSON、错误处理、内存缓存、模拟网络延迟
   ============================================================ */

import { sleep } from './utils.js';

const BASE_URL = 'data/';

/* 内存缓存：同一会话内重复请求直接命中缓存（下拉刷新可 force 绕过） */
const memoryCache = new Map();

/**
 * 请求本地 Mock 接口（统一入口）
 * @param {string} file   数据文件名，如 'feed.json'
 * @param {object} opts   { force=false 强制刷新, timeout=6000, delay=true 模拟网络延迟 }
 * @returns {Promise<object>} 接口响应中的 data 字段
 */
export async function fetchJSON(file, { force = false, timeout = 6000, delay = true } = {}) {
  if (!force && memoryCache.has(file)) return memoryCache.get(file);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(`${BASE_URL}${file}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json || json.code !== 0) throw new Error(json?.message || '接口返回异常');
    // 模拟真实网络延迟，让骨架屏 / 加载状态可见
    if (delay) await sleep(300 + Math.random() * 400);
    memoryCache.set(file, json.data);
    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('请求超时，请检查网络后重试');
    }
    // fetch 对 file:// 协议会直接失败，给出可操作的提示
    throw new Error('数据加载失败，请确认已通过本地服务器打开页面（如 Live Server 或 python -m http.server）');
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- 各 Mock 接口封装（均返回 Promise<data>） ---------- */

/** 首页推荐流 */
export const fetchFeed = (opts) => fetchJSON('feed.json', opts);

/** 栏目分类（推荐 / 热榜 / 圆桌 / 盐选 / 分类） */
export const fetchCategories = (opts) => fetchJSON('categories.json', opts);

/** 问题列表（搜索用） */
export const fetchQuestions = (opts) => fetchJSON('questions.json', opts);

/** 问题详情 + 回答列表 */
export const fetchQuestionDetail = (opts) => fetchJSON('question_detail.json', opts);

/** 用户信息（我的 + 他人主页） */
export const fetchUser = (opts) => fetchJSON('user.json', opts);

/** 消息通知 */
export const fetchNotifications = (opts) => fetchJSON('notifications.json', opts);

/** 后台管理数据 */
export const fetchAdmin = (opts) => fetchJSON('admin.json', opts);

/** AI 直答（欢迎语 + 猜你想问 + 问答库） */
export const fetchAI = (opts) => fetchJSON('ai.json', opts);
