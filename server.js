/* 24002120314 樊博 · 2026-12-04 · Node + SQLite 后端服务 */
/* ============================================================
   彧（yù）· 路径 A 后端
   - 静态资源服务
   - SQLite 真实数据库（fan_questions / fan_answers / fan_users / fan_comments / fan_admins / fan_accounts）
   - 前台列表 / 详情 / 搜索 / 回答详情 API
   - 管理员登录注册、token 鉴权、三实体 CRUD、统计接口
   ============================================================ */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'yu.db');

function loadEnvFile() {
  try {
    const file = path.join(ROOT, '.env');
    if (!fs.existsSync(file)) return;
    fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line) => {
      const clean = line.trim();
      if (!clean || clean.startsWith('#')) return;
      const idx = clean.indexOf('=');
      if (idx <= 0) return;
      const key = clean.slice(0, idx).trim();
      const value = clean.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (key && process.env[key] === undefined) process.env[key] = value;
    });
  } catch {
    /* 没有 .env 时忽略 */
  }
}
loadEnvFile();

const PORT = Number(process.env.PORT) || 8080;
const SECRET = process.env.YU_SECRET || 'yu-course-project-2026';
const TOKEN_TTL = 2 * 60 * 60 * 1000;

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL;');

/* 兼容旧数据库：把未加前缀的表迁移为 fan_ 前缀。
   这是幂等操作；新库或已迁移库不会重复执行。 */
const LEGACY_TABLES = [
  ['questions', 'fan_questions'],
  ['answers', 'fan_answers'],
  ['users', 'fan_users'],
  ['comments', 'fan_comments'],
  ['admins', 'fan_admins'],
  ['accounts', 'fan_accounts'],
];
function migrateLegacyTables() {
  const exists = (name) => db.prepare(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?"
  ).get(name);
  for (const [oldName, newName] of LEGACY_TABLES) {
    if (exists(oldName) && !exists(newName)) {
      db.exec(`ALTER TABLE "${oldName}" RENAME TO "${newName}"`);
      console.log(`migrated table: ${oldName} -> ${newName}`);
    }
  }
}
migrateLegacyTables();

const SCHEMA = `
CREATE TABLE IF NOT EXISTS fan_questions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  author TEXT,
  excerpt TEXT,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  status TEXT DEFAULT 'published',
  time TEXT,
  data TEXT
);
CREATE TABLE IF NOT EXISTS fan_answers (
  id TEXT PRIMARY KEY,
  question_id TEXT,
  question_title TEXT,
  author TEXT,
  excerpt TEXT,
  likes INTEGER DEFAULT 0,
  status TEXT DEFAULT 'published',
  time TEXT,
  data TEXT
);
CREATE TABLE IF NOT EXISTS fan_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  bio TEXT,
  posts INTEGER DEFAULT 0,
  followers INTEGER DEFAULT 0,
  status TEXT DEFAULT 'normal',
  reg_time TEXT,
  data TEXT
);
CREATE TABLE IF NOT EXISTS fan_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  answer_id TEXT,
  name TEXT,
  text TEXT,
  time TEXT
);
CREATE TABLE IF NOT EXISTS fan_admins (
  username TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS fan_accounts (
  account TEXT PRIMARY KEY,
  name TEXT,
  password_hash TEXT,
  phone TEXT,
  email TEXT,
  created_at TEXT
);
`;
db.exec(SCHEMA);

/* ============================================================
   工具函数
   ============================================================ */
function readData(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function isoDaysAgo(dayOffset, hourOffset = 0) {
  return new Date(Date.now() - dayOffset * 86400000 - hourOffset * 3600000).toISOString();
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(`yu-admin:${password}`).digest('hex');
}

function base64url(input) {
  return Buffer.from(input).toString('base64url');
}

function signToken(payload) {
  const body = base64url(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function sendJSON(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function ok(res, data) {
  sendJSON(res, 200, { code: 0, message: 'ok', data });
}

function fail(res, status, message) {
  sendJSON(res, status, { code: status, message, data: null });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('请求体过大'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function userToken(account, name) {
  const expires = Date.now() + TOKEN_TTL;
  const token = signToken({ role: 'user', account, name, exp: expires });
  return { name, account, token, expires };
}

function isPhone(value) {
  return /^1[3-9]\d{9}$/.test(value);
}

function isEmail(value) {
  return /^[\w.%+-]+@[\w-]+(\.[\w-]+)+$/.test(value);
}

function requireAdmin(req) {
  const header = req.headers.authorization || '';
  const token = header.replace(/^Bearer\s+/i, '');
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    const err = new Error('未登录或登录已过期');
    err.status = 401;
    throw err;
  }
  return payload;
}

function parseData(row) {
  try {
    return row && row.data ? JSON.parse(row.data) : {};
  } catch {
    return {};
  }
}

/* ============================================================
   初始化种子数据（仅当数据库为空时）
   ============================================================ */
function seed() {
  const qCount = db.prepare('SELECT COUNT(*) AS n FROM fan_questions').get().n;
  if (qCount > 0) return;

  const feed = readData('feed.json').data;
  const admin = readData('admin.json').data;
  const answerData = readData('answers.json').data;
  const questionDetail = readData('question_detail.json').data;

  const feedById = {};
  feed.list.forEach((item, index) => { feedById[item.id] = { ...item, _order: index + 1 }; });

  const insertQuestion = db.prepare(`
    INSERT INTO fan_questions (id, title, category, author, excerpt, likes, comments, status, time, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  admin.questions.forEach((q, i) => {
    const f = feedById[q.id];
    const meta = answerData[q.id];
    const data = {
      tags: f && q.id === 'q1' && questionDetail.question.id === f.id
        ? questionDetail.question.tags
        : [q.category],
      detail: f && q.id === 'q1'
        ? questionDetail.question.detail
        : (f ? f.excerpt : (q.excerpt || '')),
      feed_order: f ? f._order : 0,
      is_feed: f ? 1 : 0,
      feed_from: f ? (f.feedFrom || '') : '',
      images: f ? (f.images || []) : [],
      discuss: f ? (f.discuss || null) : null,
      feed_author: f
        ? {
          seed: f.author.seed || 0,
          avatar: f.author.avatar || '',
          followerText: f.author.followerText || '',
          verified: !!f.author.verified,
        }
        : { seed: 0, avatar: '', followerText: '', verified: false },
      collects: f ? (f.collects || 0) : 0,
      answer_count: meta ? (meta.question.answerCount || 0) : 0,
      follow_count: meta ? (meta.question.followCount || 0) : 0,
      view_count: f && q.id === 'q1' ? (questionDetail.question.viewCount || 0) : 0,
    };
    insertQuestion.run(
      q.id,
      f ? f.title : q.title,
      q.category,
      f ? f.author.name : q.author,
      f ? f.excerpt : q.excerpt,
      f ? f.upvotes : q.likes,
      f ? f.comments : q.comments,
      q.status,
      isoDaysAgo(i % 7, i % 5),
      JSON.stringify(data),
    );
  });

  const insertAnswer = db.prepare(`
    INSERT INTO fan_answers (id, question_id, question_title, author, excerpt, likes, status, time, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertComment = db.prepare(
    'INSERT INTO fan_comments (answer_id, name, text, time) VALUES (?, ?, ?, ?)',
  );
  admin.answers.forEach((a, i) => {
    const qid = `q${i + 1}`;
    const meta = answerData[qid];
    const full = meta ? meta.answer : null;
    const content = full
      ? full.content
      : `<p>${escapeHtml(a.excerpt)}</p>`;
    const data = {
      content,
      author_bio: full ? (full.author.bio || '社区答主') : '社区答主',
      avatar: full ? (full.author.avatar || '') : '',
      avatar_seed: full ? (full.avatarSeed || 0) : 0,
      verified: full ? !!full.author.verified : false,
      collects: full ? (full.collects || 0) : 0,
      comment_count: full ? (full.commentCount || 0) : 0,
      listeners: full ? (full.listeners || 0) : 0,
    };
    insertAnswer.run(
      a.id,
      qid,
      meta ? meta.question.title : a.questionTitle,
      full ? full.author.name : a.author,
      a.excerpt,
      full ? full.likes : a.likes,
      a.status,
      isoDaysAgo(i % 7, (i + 2) % 5),
      JSON.stringify(data),
    );
    if (full && Array.isArray(full.comments)) {
      full.comments.forEach((c) => {
        insertComment.run(a.id, c.name, c.text, c.time || new Date().toISOString());
      });
    }
  });

  const insertUser = db.prepare(`
    INSERT INTO fan_users (id, name, bio, posts, followers, status, reg_time, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  admin.users.forEach((u) => {
    insertUser.run(
      u.id,
      u.name,
      u.bio || '',
      u.posts || 0,
      u.followers || 0,
      u.status || 'normal',
      u.regTime || '',
      JSON.stringify({ avatar_seed: 0 }),
    );
  });

  const adminCount = db.prepare('SELECT COUNT(*) AS n FROM fan_admins').get().n;
  if (adminCount === 0) {
    db.prepare('INSERT INTO fan_admins (username, password_hash, created_at) VALUES (?, ?, ?)')
      .run('admin', hashPassword('123456'), new Date().toISOString());
  }
  console.log('database seeded');
}

seed();

/* ============================================================
   前台数据 API
   ============================================================ */
function questionRow(id) {
  return db.prepare('SELECT * FROM fan_questions WHERE id = ?').get(id);
}

function questionAnswers(id) {
  return db.prepare(
    "SELECT * FROM fan_answers WHERE question_id = ? AND status = 'published' ORDER BY likes DESC",
  ).all(id);
}

function answerComments(answerId) {
  return db.prepare('SELECT name, text, time FROM fan_comments WHERE answer_id = ? ORDER BY id ASC')
    .all(answerId);
}

function buildQuestion(row) {
  const data = parseData(row);
  return {
    id: row.id,
    title: row.title,
    detail: data.detail || row.excerpt || '',
    tags: Array.isArray(data.tags) ? data.tags : (row.category ? [row.category] : []),
    author: { name: row.author || '匿名', seed: (data.feed_author && data.feed_author.seed) || 0 },
    followCount: data.follow_count || 0,
    viewCount: data.view_count || 0,
    answerCount: data.answer_count || 0,
    time: row.time,
  };
}

function buildAnswer(row) {
  const data = parseData(row);
  return {
    id: row.id,
    author: {
      name: row.author || '匿名',
      bio: data.author_bio || '',
      avatar: data.avatar || '',
      verified: !!data.verified,
    },
    avatarSeed: data.avatar_seed || 0,
    time: row.time,
    likes: row.likes || 0,
    collects: data.collects || 0,
    commentCount: data.comment_count || 0,
    listeners: data.listeners || 0,
    content: data.content || `<p>${escapeHtml(row.excerpt || '')}</p>`,
    comments: answerComments(row.id),
  };
}

function feedList() {
  const rows = db.prepare(
    "SELECT * FROM fan_questions WHERE status = 'published' ORDER BY time DESC",
  ).all();
  return rows
    .map((row) => {
      const data = parseData(row);
      if (!data.is_feed) return null;
      const hasAnswer = db.prepare(
        "SELECT COUNT(*) AS n FROM fan_answers WHERE question_id = ? AND status = 'published'",
      ).get(row.id).n > 0;
      return {
        id: row.id,
        feedFrom: data.feed_from || '',
        title: row.title,
        author: {
          name: row.author || '匿名',
          seed: (data.feed_author && data.feed_author.seed) || 0,
          avatar: (data.feed_author && data.feed_author.avatar) || '',
          followerText: (data.feed_author && data.feed_author.followerText) || '',
          verified: !!(data.feed_author && data.feed_author.verified),
        },
        excerpt: row.excerpt,
        images: Array.isArray(data.images) ? data.images : [],
        upvotes: row.likes || 0,
        collects: data.collects || 0,
        comments: row.comments || 0,
        discuss: data.discuss || null,
        answerDetail: hasAnswer,
        time: row.time,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const ra = parseData(questionRow(a.id)).feed_order || 99;
      const rb = parseData(questionRow(b.id)).feed_order || 99;
      return ra - rb;
    });
}

async function handleFrontAPI(req, res, url) {
  const pathname = url.pathname;

  if (pathname === '/api/health') {
    return ok(res, { server: 'yu', db: 'sqlite', time: new Date().toISOString() });
  }

  if (pathname === '/api/feed') {
    return ok(res, { list: feedList() });
  }

  if (pathname === '/api/questions') {
    const kw = (url.searchParams.get('kw') || '').trim();
    const rows = db.prepare("SELECT * FROM fan_questions WHERE status = 'published'").all();
    const list = rows
      .filter((row) => {
        if (!kw) return true;
        const data = parseData(row);
        return [row.title, row.excerpt, row.category, ...(data.tags || [])]
          .join(' ').toLowerCase().includes(kw.toLowerCase());
      })
      .map((row) => {
        const data = parseData(row);
        return {
          id: row.id,
          title: row.title,
          excerpt: row.excerpt,
          category: row.category,
          tags: Array.isArray(data.tags) ? data.tags : (row.category ? [row.category] : []),
          answers: data.answer_count || 0,
          likes: row.likes || 0,
          time: row.time,
        };
      });
    return ok(res, { list });
  }

  const qMatch = pathname.match(/^\/api\/questions\/([^/]+)$/);
  if (qMatch) {
    let row = questionRow(decodeURIComponent(qMatch[1]));
    if (!row) row = questionRow('q1');
    if (!row) return fail(res, 404, '问题不存在');
    const answers = questionAnswers(row.id).map(buildAnswer);
    return ok(res, { question: buildQuestion(row), answers });
  }

  const aMatch = pathname.match(/^\/api\/answers\/([^/]+)$/);
  if (aMatch) {
    const qid = decodeURIComponent(aMatch[1]);
    const q = questionRow(qid);
    if (!q) return fail(res, 404, '问题不存在');
    const answerRow = questionAnswers(qid)[0];
    if (!answerRow) return fail(res, 404, '回答不存在');
    const qData = parseData(q);
    return ok(res, {
      question: {
        title: q.title,
        answerCount: qData.answer_count || 0,
        followCount: qData.follow_count || 0,
      },
      answer: buildAnswer(answerRow),
    });
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req);
    const account = String(body.account || body.phone || '').trim();
    if (!isPhone(account) && !isEmail(account)) {
      return fail(res, 400, '请输入正确的手机号或邮箱');
    }
    const mode = body.mode === 'code' ? 'code' : 'password';
    const code = String(body.code || '').trim();
    const password = String(body.password || '');
    if (mode === 'code' && code !== '123456') {
      return fail(res, 400, '验证码错误（演示验证码：123456）');
    }
    if (mode === 'password' && (password.length < 6 || password.length > 20)) {
      return fail(res, 400, '密码长度需为 6-20 个字符');
    }
    let row = db.prepare('SELECT * FROM fan_accounts WHERE account = ?').get(account);
    let name;
    if (!row) {
      name = isEmail(account) ? account.split('@')[0] : `用户${account.slice(-4)}`;
      db.prepare(`INSERT INTO fan_accounts (account,name,password_hash,phone,email,created_at)
        VALUES (?,?,?,?,?,?)`).run(
        account,
        name,
        mode === 'password' ? hashPassword(password) : null,
        isPhone(account) ? account : null,
        isEmail(account) ? account : null,
        new Date().toISOString(),
      );
      row = db.prepare('SELECT * FROM fan_accounts WHERE account = ?').get(account);
    } else {
      name = row.name || (isEmail(account) ? account.split('@')[0] : `用户${account.slice(-4)}`);
      if (mode === 'password') {
        if (!row.password_hash) return fail(res, 401, '该账号尚未设置密码，请使用验证码登录');
        if (row.password_hash !== hashPassword(password)) return fail(res, 401, '密码错误，请重试');
      }
    }
    return ok(res, userToken(account, name));
  }

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const account = String(body.account || '').trim();
    const password = String(body.password || '');
    if (!/^[一-龥A-Za-z0-9_]{2,12}$/.test(name)) {
      return fail(res, 400, '用户名需为 2-12 位中英文、数字或下划线');
    }
    if (!isPhone(account) && !isEmail(account)) {
      return fail(res, 400, '请输入正确的手机号或邮箱');
    }
    if (password.length < 6 || password.length > 20) {
      return fail(res, 400, '密码长度需为 6-20 个字符');
    }
    if (db.prepare('SELECT 1 FROM fan_accounts WHERE account = ?').get(account)) {
      return fail(res, 409, '该手机号或邮箱已注册');
    }
    db.prepare(`INSERT INTO fan_accounts (account,name,password_hash,phone,email,created_at)
      VALUES (?,?,?,?,?,?)`).run(
      account,
      name,
      hashPassword(password),
      isPhone(account) ? account : null,
      isEmail(account) ? account : null,
      new Date().toISOString(),
    );
    return ok(res, userToken(account, name));
  }

  if (pathname === '/api/ai/chat' && req.method === 'POST') {
    const body = await readBody(req);
    const question = String(body.question || '').trim();
    if (!question) return fail(res, 400, '请输入问题');
    const apiKey = process.env.LLM_API_KEY;
    const apiBase = process.env.LLM_API_BASE;
    const model = process.env.LLM_MODEL;
    if (!apiKey || !apiBase || !model) {
      return fail(res, 503, 'LLM 未配置：请在 .env 中填写 LLM_API_KEY、LLM_API_BASE、LLM_MODEL');
    }
    const endpoint = /\/chat\/completions$/.test(apiBase)
      ? apiBase
      : `${apiBase.replace(/\/$/, '')}/chat/completions`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const upstream = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: '你是彧社区里的 AI 助手「看山」。回答要温和、简洁、有条理，优先给出可执行建议，控制在 400 字以内。',
            },
            { role: 'user', content: question },
          ],
          temperature: 0.6,
          max_tokens: 800,
        }),
      });
      const text = await upstream.text();
      let data;
      try { data = JSON.parse(text); } catch { data = null; }
      if (!upstream.ok) {
        return fail(res, 502, (data && (data.error?.message || data.message)) || `LLM 请求失败（HTTP ${upstream.status}）`);
      }
      const answer = data && data.choices && data.choices[0] && data.choices[0].message
        && data.choices[0].message.content;
      if (!answer) return fail(res, 502, 'LLM 返回内容为空');
      return ok(res, { answer: String(answer).trim(), model });
    } catch (err) {
      if (err.name === 'AbortError') return fail(res, 504, 'LLM 请求超时');
      return fail(res, 502, `LLM 请求失败：${err.message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  if (pathname === '/api/channels') {
    return ok(res, readData('channels.json').data);
  }
  if (pathname === '/api/user') {
    return ok(res, readData('user.json').data);
  }
  if (pathname === '/api/notifications') {
    return ok(res, readData('notifications.json').data);
  }
  if (pathname === '/api/ai') {
    return ok(res, readData('ai.json').data);
  }

  return false;
}

/* ============================================================
   管理员 API
   ============================================================ */
const ENTITY_TABLE = { questions: 'fan_questions', answers: 'fan_answers', users: 'fan_users' };
const ENTITY_SEARCH = {
  questions: ['title', 'category', 'author', 'excerpt', 'status'],
  answers: ['question_title', 'author', 'excerpt', 'status'],
  users: ['name', 'bio', 'status'],
};

function adminQuestionRow(row) {
  const data = parseData(row);
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    author: row.author,
    excerpt: row.excerpt,
    detail: data.detail || '',
    likes: row.likes,
    comments: row.comments,
    status: row.status,
    time: row.time,
  };
}

function adminAnswerRow(row) {
  const data = parseData(row);
  return {
    id: row.id,
    questionTitle: row.question_title,
    author: row.author,
    excerpt: row.excerpt,
    content: data.content || '',
    likes: row.likes,
    status: row.status,
    time: row.time,
  };
}

function adminUserRow(row) {
  return {
    id: row.id,
    name: row.name,
    bio: row.bio,
    posts: row.posts,
    followers: row.followers,
    status: row.status,
    regTime: row.reg_time,
  };
}

function adminRow(entity, row) {
  if (entity === 'questions') return adminQuestionRow(row);
  if (entity === 'answers') return adminAnswerRow(row);
  return adminUserRow(row);
}

function adminStats() {
  const count = (sql) => db.prepare(sql).get().n;
  const totals = {
    questions: count('SELECT COUNT(*) AS n FROM fan_questions'),
    answers: count('SELECT COUNT(*) AS n FROM fan_answers'),
    users: count('SELECT COUNT(*) AS n FROM fan_users'),
    pending: count("SELECT COUNT(*) AS n FROM fan_questions WHERE status = 'pending'")
      + count("SELECT COUNT(*) AS n FROM fan_answers WHERE status = 'pending'"),
    bannedUsers: count("SELECT COUNT(*) AS n FROM fan_users WHERE status = 'banned'"),
  };
  const day = 86400000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * day);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    days.push({ key, label: `${d.getMonth() + 1}/${d.getDate()}`, questions: 0, answers: 0 });
  }
  const byKey = new Map(days.map((d) => [d.key, d]));
  const keyOf = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  db.prepare('SELECT time FROM fan_questions').all().forEach((r) => {
    const slot = byKey.get(keyOf(r.time));
    if (slot) slot.questions += 1;
  });
  db.prepare('SELECT time FROM fan_answers').all().forEach((r) => {
    const slot = byKey.get(keyOf(r.time));
    if (slot) slot.answers += 1;
  });
  return {
    totals,
    trend: days.map(({ label, questions, answers }) => ({ label, questions, answers })),
  };
}

function adminList(entity, page, size, keyword) {
  const table = ENTITY_TABLE[entity];
  const fields = ENTITY_SEARCH[entity];
  const kw = String(keyword || '').trim();
  let where = '';
  const params = [];
  if (kw) {
    where = `WHERE ${fields.map((f) => `${f} LIKE ?`).join(' OR ')}`;
    fields.forEach(() => params.push(`%${kw}%`));
  }
  const total = db.prepare(`SELECT COUNT(*) AS n FROM ${table} ${where}`).get(...params).n;
  const pages = Math.max(1, Math.ceil(total / size));
  const safePage = Math.min(Math.max(1, page), pages);
  const offset = (safePage - 1) * size;
  const order = entity === 'users' ? 'reg_time DESC' : 'time DESC';
  const rows = db.prepare(`SELECT * FROM ${table} ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...params, size, offset);
  return {
    list: rows.map((row) => adminRow(entity, row)),
    total,
    page: safePage,
    size,
    pages,
  };
}

function adminCreate(entity, payload) {
  const id = `${entity === 'questions' ? 'q' : entity === 'answers' ? 'a' : 'u'}-${Date.now()}`;
  const now = new Date().toISOString();
  if (entity === 'questions') {
    const data = {
      tags: [payload.category || '未分类'],
      detail: payload.detail || payload.excerpt || '',
      feed_order: 99,
      is_feed: 1,
      feed_from: '',
      images: [],
      discuss: null,
      feed_author: { seed: 0, avatar: '', followerText: '', verified: false },
      collects: 0,
      answer_count: 0,
      follow_count: 0,
      view_count: 0,
    };
    db.prepare(`INSERT INTO fan_questions (id,title,category,author,excerpt,likes,comments,status,time,data)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
      id, payload.title, payload.category || '未分类', payload.author || '匿名',
      payload.excerpt || '', Number(payload.likes) || 0, Number(payload.comments) || 0,
      payload.status || 'published', now, JSON.stringify(data),
    );
    return adminQuestionRow(questionRow(id));
  }
  if (entity === 'answers') {
    const q = db.prepare('SELECT id FROM fan_questions WHERE title = ?').get(payload.questionTitle || '');
    const data = {
      content: payload.content || `<p>${escapeHtml(payload.excerpt || '')}</p>`,
      author_bio: '社区答主',
      avatar: '',
      avatar_seed: 0,
      verified: false,
      collects: 0,
      comment_count: 0,
      listeners: 0,
    };
    db.prepare(`INSERT INTO fan_answers (id,question_id,question_title,author,excerpt,likes,status,time,data)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(
      id, q ? q.id : null, payload.questionTitle || '', payload.author || '匿名',
      payload.excerpt || '', Number(payload.likes) || 0, payload.status || 'published',
      now, JSON.stringify(data),
    );
    return adminAnswerRow(db.prepare('SELECT * FROM fan_answers WHERE id = ?').get(id));
  }
  db.prepare(`INSERT INTO fan_users (id,name,bio,posts,followers,status,reg_time,data)
    VALUES (?,?,?,?,?,?,?,?)`).run(
    id, payload.name || '新用户', payload.bio || '', Number(payload.posts) || 0,
    Number(payload.followers) || 0, payload.status || 'normal',
    now.slice(0, 10), JSON.stringify({ avatar_seed: 0 }),
  );
  return adminUserRow(db.prepare('SELECT * FROM fan_users WHERE id = ?').get(id));
}

function adminUpdate(entity, id, payload) {
  if (entity === 'questions') {
    const row = questionRow(id);
    if (!row) throw Object.assign(new Error('记录不存在'), { status: 404 });
    const data = parseData(row);
    if (payload.category) {
      data.tags = [payload.category];
    }
    if (payload.detail !== undefined) data.detail = payload.detail;
    db.prepare(`UPDATE fan_questions SET title=?, category=?, author=?, excerpt=?, likes=?, comments=?, status=?, data=? WHERE id=?`)
      .run(
        payload.title ?? row.title,
        payload.category ?? row.category,
        payload.author ?? row.author,
        payload.excerpt ?? row.excerpt,
        Number(payload.likes) || 0,
        Number(payload.comments) || 0,
        payload.status ?? row.status,
        JSON.stringify(data),
        id,
      );
    return adminQuestionRow(questionRow(id));
  }
  if (entity === 'answers') {
    const row = db.prepare('SELECT * FROM fan_answers WHERE id = ?').get(id);
    if (!row) throw Object.assign(new Error('记录不存在'), { status: 404 });
    const data = parseData(row);
    if (payload.content !== undefined) data.content = payload.content;
    const q = db.prepare('SELECT id FROM fan_questions WHERE title = ?').get(payload.questionTitle || row.question_title);
    db.prepare(`UPDATE fan_answers SET question_id=?, question_title=?, author=?, excerpt=?, likes=?, status=?, data=? WHERE id=?`)
      .run(
        q ? q.id : row.question_id,
        payload.questionTitle ?? row.question_title,
        payload.author ?? row.author,
        payload.excerpt ?? row.excerpt,
        Number(payload.likes) || 0,
        payload.status ?? row.status,
        JSON.stringify(data),
        id,
      );
    return adminAnswerRow(db.prepare('SELECT * FROM fan_answers WHERE id = ?').get(id));
  }
  const row = db.prepare('SELECT * FROM fan_users WHERE id = ?').get(id);
  if (!row) throw Object.assign(new Error('记录不存在'), { status: 404 });
  db.prepare('UPDATE fan_users SET name=?, bio=?, posts=?, followers=?, status=? WHERE id=?')
    .run(
      payload.name ?? row.name,
      payload.bio ?? row.bio,
      Number(payload.posts) || 0,
      Number(payload.followers) || 0,
      payload.status ?? row.status,
      id,
    );
  return adminUserRow(db.prepare('SELECT * FROM fan_users WHERE id = ?').get(id));
}

function adminDelete(entity, id) {
  const table = ENTITY_TABLE[entity];
  if (!table) throw Object.assign(new Error('未知实体'), { status: 400 });
  const info = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  if (!info.changes) throw Object.assign(new Error('记录不存在'), { status: 404 });
  return true;
}

async function handleAdminAPI(req, res, url) {
  const pathname = url.pathname;
  if (pathname === '/api/admin/login' && req.method === 'POST') {
    const body = await readBody(req);
    const row = db.prepare('SELECT * FROM fan_admins WHERE username = ?').get(String(body.username || '').trim());
    if (!row || row.password_hash !== hashPassword(body.password || '')) {
      return fail(res, 401, '账号或密码错误');
    }
    const expires = Date.now() + TOKEN_TTL;
    const token = signToken({ role: 'admin', username: row.username, exp: expires });
    return ok(res, { username: row.username, token, expires });
  }
  if (pathname === '/api/admin/register' && req.method === 'POST') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (username.length < 3 || username.length > 20) return fail(res, 400, '账号长度需为 3-20 个字符');
    if (password.length < 6 || password.length > 20) return fail(res, 400, '密码长度需为 6-20 个字符');
    if (db.prepare('SELECT 1 FROM fan_admins WHERE username = ?').get(username)) {
      return fail(res, 409, '该账号已存在');
    }
    db.prepare('INSERT INTO fan_admins (username, password_hash, created_at) VALUES (?,?,?)')
      .run(username, hashPassword(password), new Date().toISOString());
    const expires = Date.now() + TOKEN_TTL;
    const token = signToken({ role: 'admin', username, exp: expires });
    return ok(res, { username, token, expires });
  }

  if (!pathname.startsWith('/api/admin/')) return false;
  requireAdmin(req);

  if (pathname === '/api/admin/stats' && req.method === 'GET') {
    return ok(res, adminStats());
  }

  const listMatch = pathname.match(/^\/api\/admin\/(questions|answers|users)$/);
  if (listMatch) {
    const entity = listMatch[1];
    if (req.method === 'GET') {
      const page = Number(url.searchParams.get('page')) || 1;
      const size = Math.min(50, Number(url.searchParams.get('size')) || 5);
      const keyword = url.searchParams.get('keyword') || '';
      return ok(res, adminList(entity, page, size, keyword));
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      return ok(res, adminCreate(entity, body));
    }
  }

  const itemMatch = pathname.match(/^\/api\/admin\/(questions|answers|users)\/([^/]+)$/);
  if (itemMatch) {
    const entity = itemMatch[1];
    const id = decodeURIComponent(itemMatch[2]);
    if (req.method === 'PUT') {
      const body = await readBody(req);
      return ok(res, adminUpdate(entity, id, body));
    }
    if (req.method === 'DELETE') {
      adminDelete(entity, id);
      return ok(res, true);
    }
  }

  return false;
}

/* ============================================================
   静态资源
   ============================================================ */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
};

function serveStatic(req, res, url) {
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  const file = path.normalize(path.join(ROOT, pathname));
  const relative = path.relative(ROOT, file);
  if (relative.startsWith('..') || path.isAbsolute(relative) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(file).pipe(res);
}

/* ============================================================
   请求分发
   ============================================================ */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  try {
    if (url.pathname.startsWith('/api/admin/')) {
      const handled = await handleAdminAPI(req, res, url);
      if (handled !== false) return;
      return fail(res, 404, '接口不存在');
    }
    if (url.pathname.startsWith('/api/')) {
      const handled = await handleFrontAPI(req, res, url);
      if (handled !== false) return;
      return fail(res, 404, '接口不存在');
    }
    serveStatic(req, res, url);
  } catch (err) {
    console.error(err);
    const status = err.status || 500;
    return fail(res, status, err.message || '服务器内部错误');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`彧（yù）server running: http://127.0.0.1:${PORT}/`);
  console.log(`SQLite: ${DB_FILE}`);
});
