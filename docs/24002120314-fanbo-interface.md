# 24002120314 樊博 · 接口文档

> 课程：高级网页设计 I
> 后端路径：**路径 A（Node.js + SQLite）**
> Base URL：`http://127.0.0.1:8080/api`
> 数据格式：`application/json; charset=utf-8`
> 静态回退：在 Live Server 等纯静态环境下，`js/api.js` 会自动回退到 `data/*.json`；后台与登录接口必须通过 `node server.js` 启动。

## 1. 统一响应格式

```json
{ "code": 0, "message": "ok", "data": { } }
```

- `code = 0`：成功；
- `code = 400/401/404/409/500/502/503/504`：失败，`message` 为中文错误说明；
- 所有后台接口需在请求头携带：

```http
Authorization: Bearer <adminToken>
```

## 2. 前台接口

### 2.1 健康检查

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `GET /api/health` |
| 参数 | 无 |
| 说明 | 检查 Node 服务与 SQLite 是否就绪 |

```json
{ "code": 0, "message": "ok", "data": { "server": "yu", "db": "sqlite", "time": "2026-12-04T06:35:53.849Z" } }
```

### 2.2 首页推荐流

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `GET /api/feed` |
| 参数 | 无 |
| 说明 | 返回 `is_feed = 1` 且已发布的问题卡片，按 `feed_order` 排序；后台新增的问题会进入该接口 |

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": "q1",
        "feedFrom": "",
        "title": "人要怎样才能过好这一生？又能给这个世界留下什么？",
        "author": { "name": "青夜", "seed": 2, "avatar": "images/avatars/qingye.svg", "followerText": "", "verified": false },
        "excerpt": "先讲一个故事。一位百岁老人被问到……",
        "images": ["images/illustrations/cat-autumn.svg"],
        "upvotes": 233,
        "collects": 47,
        "comments": 24,
        "discuss": { "text": "人要怎样才能过好这一生", "count": "1198 万人正在热议" },
        "answerDetail": true,
        "time": "2026-12-04T06:35:04.254Z"
      }
    ]
  }
}
```

### 2.3 问题列表 / 搜索

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `GET /api/questions` |
| 参数 | `kw`（可选）：关键词，匹配标题/摘要/分类/标签 |
| 说明 | 返回已发布问题列表，供搜索页与问题列表使用 |

```http
GET /api/questions?kw=熬夜
```

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": "q3",
        "title": "长期熬夜的人，后来都怎么样了？",
        "excerpt": "长期熬夜的人，最后大多会变成两种样子。",
        "category": "健康",
        "tags": ["健康"],
        "answers": 2034,
        "likes": 3421,
        "time": "2026-12-03T05:35:04.254Z"
      }
    ]
  }
}
```

### 2.4 问题详情 + 回答列表

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `GET /api/questions/:id` |
| 参数 | 路径 `id`：问题 ID（如 `q1`） |
| 说明 | 返回问题详情与已发布回答；未找到时服务端回退到 `q1`，兼容热榜跳转 |

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "question": {
      "id": "q1",
      "title": "人要怎样才能过好这一生？又能给这个世界留下什么？",
      "detail": "我们这一代人，比任何时候都更努力，也更焦虑……",
      "tags": ["人生", "成长", "生活"],
      "author": { "name": "青夜", "seed": 2 },
      "followCount": 2589,
      "viewCount": 189321,
      "answerCount": 1039,
      "time": "2026-12-04T06:35:04.254Z"
    },
    "answers": [
      {
        "id": "a1",
        "author": { "name": "青夜", "bio": "清风烈阳秋，谁人道我忧。", "avatar": "images/avatars/qingye.svg", "verified": true },
        "avatarSeed": 2,
        "time": "2026-12-04T04:35:04.254Z",
        "likes": 253,
        "collects": 48,
        "commentCount": 25,
        "listeners": 2,
        "content": "<p>先讲一个故事。</p>……",
        "comments": [{ "name": "阿澈", "text": "说得真好……", "time": "2026-12-04T11:02:00" }]
      }
    ]
  }
}
```

### 2.5 回答内部详情

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `GET /api/answers/:id` |
| 参数 | 路径 `id`：问题 ID（如 `q1`） |
| 说明 | 返回第一条已发布回答与问题统计；回答正文支持 HTML 段落 |

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "question": { "title": "人要怎样才能过好这一生？又能给这个世界留下什么？", "answerCount": 1039, "followCount": 2589 },
    "answer": {
      "id": "a1",
      "author": { "name": "青夜", "bio": "清风烈阳秋，谁人道我忧。", "avatar": "images/avatars/qingye.svg", "verified": true },
      "avatarSeed": 2,
      "likes": 253,
      "collects": 48,
      "commentCount": 25,
      "listeners": 2,
      "content": "<p>先讲一个故事。</p>……",
      "comments": []
    }
  }
}
```

### 2.6 频道 / 用户 / 通知 / AI 配置

| 方法/路径 | 说明 |
| --- | --- |
| `GET /api/channels` | 首页频道数据（热榜 / 故事 / 知识），来自 `data/channels.json` |
| `GET /api/user` | 我的 / 他人主页数据，来自 `data/user.json` |
| `GET /api/notifications` | 消息通知，来自 `data/notifications.json` |
| `GET /api/ai` | 看山欢迎语、猜你想问、本地问答库，来自 `data/ai.json` |

### 2.7 前台登录

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `POST /api/auth/login` |
| 请求体 | `mode`（`code` / `password`）、`account`（手机号或邮箱）、`password`（密码模式）、`code`（验证码模式，演示 123456） |
| 说明 | 验证码/密码登录；首次使用会自动创建演示账号；返回 token 与昵称 |

```json
{ "mode": "password", "account": "test@example.com", "password": "abc123456" }
```

```json
{
  "code": 0,
  "message": "ok",
  "data": { "name": "test", "account": "test@example.com", "token": "<token>", "expires": 1796374099768 }
}
```

### 2.8 前台注册

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `POST /api/auth/register` |
| 请求体 | `name`（2-12 位）、`account`（手机号/邮箱）、`password`（6-20 位） |
| 说明 | 账号唯一；密码在服务端使用 SHA-256 哈希存储 |

```json
{ "name": "tester", "account": "new@example.com", "password": "abc123456" }
```

```json
{ "code": 0, "message": "ok", "data": { "name": "tester", "account": "new@example.com", "token": "<token>", "expires": 1796374107866 } }
```

### 2.9 LLM 看山对话

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `POST /api/ai/chat` |
| 请求体 | `question`：用户问题 |
| 说明 | 服务端读取 `.env` 中的 `LLM_API_KEY` / `LLM_API_BASE` / `LLM_MODEL`，调用 SiliconFlow OpenAI 兼容接口；Key 不暴露给前端 |

```json
{ "question": "用一句话介绍你自己，并说明你能帮我做什么。" }
```

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "answer": "我是彧社区的 AI 助手「看山」，一个温和、务实的对话伙伴。……",
    "model": "deepseek-ai/DeepSeek-V4.1-Flash"
  }
}
```

未配置 `.env` 时返回：

```json
{ "code": 503, "message": "LLM 未配置：请在 .env 中填写 LLM_API_KEY、LLM_API_BASE、LLM_MODEL", "data": null }
```

## 3. 后台接口

### 3.1 管理员登录 / 注册

| 方法/路径 | 请求体 | 说明 |
| --- | --- | --- |
| `POST /api/admin/login` | `username`, `password` | 返回 `{ username, token, expires }` |
| `POST /api/admin/register` | `username`, `password` | 账号唯一，注册后直接返回 token |

演示账号：`admin / 123456`（服务端 SQLite `fan_admins` 表，密码 SHA-256 哈希）。

### 3.2 仪表盘统计

| 项目 | 内容 |
| --- | --- |
| 方法/路径 | `GET /api/admin/stats` |
| 鉴权 | Bearer token |
| 说明 | 统计问题/回答/用户总数、待审核、封禁用户；返回近 7 天问题与回答增长数据，供 Canvas 图表使用 |

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "totals": { "questions": 15, "answers": 12, "users": 10, "pending": 5, "bannedUsers": 2 },
    "trend": [
      { "label": "11/28", "questions": 2, "answers": 1 },
      { "label": "12/4", "questions": 2, "answers": 2 }
    ]
  }
}
```

### 3.3 三实体管理接口

| 实体 | 列表 / 搜索 / 分页 | 新增 | 修改 | 删除 |
| --- | --- | --- | --- | --- |
| 问题 | `GET /api/admin/questions?page=1&size=5&keyword=` | `POST /api/admin/questions` | `PUT /api/admin/questions/:id` | `DELETE /api/admin/questions/:id` |
| 回答 | `GET /api/admin/answers?...` | `POST /api/admin/answers` | `PUT /api/admin/answers/:id` | `DELETE /api/admin/answers/:id` |
| 用户 | `GET /api/admin/users?...` | `POST /api/admin/users` | `PUT /api/admin/users/:id` | `DELETE /api/admin/users/:id` |

列表响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [{ "id": "q1", "title": "人要怎样才能过好这一生？", "category": "人生", "author": "青夜", "excerpt": "先讲一个故事……", "detail": "我们这一代人……", "likes": 233, "comments": 24, "status": "published", "time": "2026-12-04T06:35:04.254Z" }],
    "total": 15,
    "page": 1,
    "size": 5,
    "pages": 3
  }
}
```

新增/修改问题请求示例：

```json
{
  "title": "路径 A 测试问题",
  "category": "测试",
  "author": "测试员",
  "excerpt": "列表摘要",
  "detail": "问题详情正文",
  "likes": 7,
  "comments": 3,
  "status": "published"
}
```

新增/修改回答请求示例：

```json
{
  "questionTitle": "人要怎样才能过好这一生？又能给这个世界留下什么？",
  "author": "测试员",
  "excerpt": "列表摘要",
  "content": "<p>回答全文 HTML</p>",
  "likes": 3,
  "status": "published"
}
```

新增/修改用户请求示例：

```json
{ "name": "测试用户", "bio": "简介", "posts": 0, "followers": 0, "status": "normal" }
```

## 4. 错误码与鉴权

| HTTP | 场景 |
| --- | --- |
| 400 | 参数不合法（账号/密码/用户名/验证码） |
| 401 | 未登录、token 过期或密码错误 |
| 404 | 资源不存在 |
| 409 | 账号/邮箱已注册 |
| 502 | LLM 上游返回失败 |
| 503 | LLM 未配置或后台服务不可用 |
| 504 | LLM 请求超时 |

后台接口在 `js/adminApi.js` 中统一携带 token；收到 401 会清除本地 token 并回到登录页。

## 5. 测试与截图

- 接口测试命令与结果见 `docs/screenshots/`；
- 接口响应截图：`api-health.png`、`api-feed.png`、`api-search.png`；
- 关键截图：`admin-login.png`、`admin-dashboard.png`、`admin-questions.png`、`login-captcha.png`、`ai-llm.png`；
- 页面截图：`home.png`、`question-detail.png`、`answer-detail.png`、`channel-hot.png`、`channel-story.png`、`channel-knowledge.png`。
