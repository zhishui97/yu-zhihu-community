/* 24002120314 樊博 · 2026-12-04 · 接口封装（路径 A） */
/* ============================================================
   彧（yù）· 接口封装层
   优先请求 Node + SQLite 的 /api 接口；
   静态服务器 / Live Server 下自动回退到 data/*.json。
   ============================================================ */

import { fanSleep } from './utils.js';

const API_BASE = 'api/';
const DATA_BASE = 'data/';
const memoryCache = new Map();

/* ---------- 本地静态 JSON（回退） ---------- */
export async function fanFetchJSON(file, { force = false, timeout = 6000, delay = true } = {}) {
  const key = `data:${file}`;
  if (!force && memoryCache.has(key)) return memoryCache.get(key);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(`${DATA_BASE}${file}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json || json.code !== 0) throw new Error(json?.message || '接口返回异常');
    if (delay) await fanSleep(200 + Math.random() * 250);
    memoryCache.set(key, json.data);
    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('请求超时，请检查网络后重试');
    }
    throw new Error('数据加载失败，请确认已通过本地服务器打开页面（如 Live Server 或 python -m http.server）');
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- Node 后端 API ---------- */
async function fetchAPI(pathname, { force = false, timeout = 6000, delay = true } = {}) {
  const key = `api:${pathname}`;
  if (!force && memoryCache.has(key)) return memoryCache.get(key);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(`${API_BASE}${pathname}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const json = await res.json();
    if (!json || json.code !== 0) throw new Error(json?.message || '接口返回异常');
    if (delay) await fanSleep(100 + Math.random() * 180);
    memoryCache.set(key, json.data);
    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('请求超时，请检查网络后重试');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function postAPI(pathname, body, { timeout = 30000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(`${API_BASE}${pathname}`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    let json = null;
    try { json = await res.json(); } catch { /* ignore */ }
    if (!res.ok || !json || json.code !== 0) {
      const err = new Error((json && json.message) || `HTTP ${res.status}`);
      err.code = res.status;
      throw err;
    }
    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('请求超时，请稍后重试');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function apiOrStatic(pathname, staticFile, opts, transform) {
  try {
    return await fetchAPI(pathname, opts);
  } catch {
    const data = await fanFetchJSON(staticFile, opts);
    return transform ? transform(data) : data;
  }
}

/* ============================================================
   前台数据
   ============================================================ */

/** 首页推荐流 */
export const fanFetchFeed = (opts) => apiOrStatic('feed', 'feed.json', opts);

/** 问题列表（搜索用） */
export const fanFetchQuestions = (opts = {}) => {
  const kw = opts && opts.kw ? `?kw=${encodeURIComponent(opts.kw)}` : '';
  return apiOrStatic(`questions${kw}`, 'questions.json', opts);
};

/** 问题详情 + 回答列表（URL 传参 id） */
export function fanFetchQuestionDetail(id = 'q1', opts = {}) {
  if (id && typeof id === 'object') {
    opts = id;
    id = 'q1';
  }
  return apiOrStatic(
    `questions/${encodeURIComponent(id)}`,
    'question_detail.json',
    opts,
  );
}

/** 回答内部详情（按问题 id 取） */
export function fanFetchAnswerDetail(id = 'q1', opts = {}) {
  if (id && typeof id === 'object') {
    opts = id;
    id = 'q1';
  }
  return apiOrStatic(
    `answers/${encodeURIComponent(id)}`,
    'answers.json',
    opts,
    (map) => map[id] || map.q1,
  );
}

/** 首页频道（热榜 / 故事 / 知识） */
export const fanFetchChannels = (opts) => apiOrStatic('channels', 'channels.json', opts);

/** 用户信息（我的 + 他人主页） */
export const fanFetchUser = (opts) => apiOrStatic('user', 'user.json', opts);

/** 消息通知 */
export const fanFetchNotifications = (opts) => apiOrStatic('notifications', 'notifications.json', opts);

/** AI 直答（欢迎语 + 猜你想问 + 问答库） */
export const fanFetchAI = (opts) => apiOrStatic('ai', 'ai.json', opts);

/* ---------- 登录 / 注册 ---------- */
export const fanLoginAccount = (payload) => postAPI('auth/login', payload);
export const fanRegisterAccount = (payload) => postAPI('auth/register', payload);

/* ---------- LLM 看山 ---------- */
export const fanFetchAIChat = (question) => postAPI('ai/chat', { question }, { timeout: 35000 });

/* ---------- 纯静态数据 ---------- */
export const fanFetchCategories = (opts) => fanFetchJSON('categories.json', opts);

/** 后台种子（旧接口保留；后台页面使用 js/adminApi.js） */
export const fanFetchAdmin = (opts) => fanFetchJSON('admin.json', opts);

/** 兼容旧调用；回答页已改用 fanFetchAnswerDetail */
export const fanFetchAnswers = (opts) => fanFetchJSON('answers.json', opts);
