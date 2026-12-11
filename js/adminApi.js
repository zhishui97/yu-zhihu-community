/* 24002120314 樊博 · 2026-12-04 · 后台管理接口（路径 A） */
/* ============================================================
   彧（yù）· 后台 API 客户端
   - 管理员登录 / 注册 / token
   - 问题 / 回答 / 用户 的列表、搜索、分页、增删改
   - 仪表盘统计（由 Node + SQLite 统计接口返回）
   ============================================================ */

import { fanStorage } from './utils.js';

const API = '/api/admin';
const TOKEN_KEY = 'fan_admin_token';

function readSession() {
  const session = fanStorage.get(TOKEN_KEY, null);
  if (!session || !session.token || !session.expires) return null;
  if (session.expires <= Date.now()) {
    fanStorage.remove(TOKEN_KEY);
    return null;
  }
  return session;
}

function saveSession(data) {
  const session = {
    token: data.token,
    username: data.username,
    expires: data.expires,
    loginAt: new Date().toISOString(),
  };
  fanStorage.set(TOKEN_KEY, session);
  return session;
}

/** 供页面初始化判断是否已登录 */
export function fanGetAdminSession() {
  return readSession();
}

async function request(pathname, { method = 'GET', body = null, auth = true } = {}) {
  const session = auth ? readSession() : null;
  if (auth && !session) {
    const err = new Error('未登录或登录已过期');
    err.code = 401;
    throw err;
  }
  const headers = { Accept: 'application/json' };
  if (auth && session) headers.Authorization = `Bearer ${session.token}`;
  let payload;
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${API}${pathname}`, { method, headers, body: payload });
  } catch {
    const err = new Error('后台服务不可用，请使用 node server.js 启动项目');
    err.code = 503;
    throw err;
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* 非 JSON 响应 */
  }
  if (!res.ok || !json || json.code !== 0) {
    if (res.status === 401) fanStorage.remove(TOKEN_KEY);
    const err = new Error((json && json.message) || `HTTP ${res.status}`);
    err.code = res.status === 401 ? 401 : ((json && json.code) || res.status);
    throw err;
  }
  return json.data;
}

/** 管理员登录 */
export async function fanAdminLogin(username, password) {
  const data = await request('/login', {
    method: 'POST',
    body: { username, password },
    auth: false,
  });
  return saveSession(data);
}

/** 管理员注册（服务端自动登录） */
export async function fanAdminRegister(username, password) {
  const data = await request('/register', {
    method: 'POST',
    body: { username, password },
    auth: false,
  });
  return saveSession(data);
}

/** 退出后台 */
export function fanAdminLogout() {
  fanStorage.remove(TOKEN_KEY);
}

/** 仪表盘统计 */
export function fanAdminStats() {
  return request('/stats');
}

/** 实体列表（搜索 + 分页） */
export function fanAdminList(entity, { page = 1, size = 5, keyword = '' } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    keyword: keyword || '',
  });
  return request(`/${entity}?${params.toString()}`);
}

/** 新增实体 */
export function fanAdminCreate(entity, payload) {
  return request(`/${entity}`, { method: 'POST', body: payload });
}

/** 更新实体 */
export function fanAdminUpdate(entity, id, payload) {
  return request(`/${entity}/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
}

/** 删除实体 */
export function fanAdminDelete(entity, id) {
  return request(`/${entity}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
