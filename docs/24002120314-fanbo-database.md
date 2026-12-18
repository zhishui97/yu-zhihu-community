# 24002120314 樊博 · 数据库文档

> 课程：高级网页设计 I
> 后端路径：**路径 A（Node.js + SQLite）**
> 数据库文件：`data/yu.db`（首次运行 `node server.js` 自动创建；`.gitignore` 已忽略本地库文件）
> 数据库导出：[database/yu.sql](../database/yu.sql)
> 说明：导出 SQL 包含建表语句与测试数据；`data/yu.db` 为运行时文件，可由 SQL 重建。

## 1. 数据库选型

- 数据库：SQLite 3（Node 24 内置 `node:sqlite`，零第三方依赖）
- 访问方式：`server.js` 中的 `DatabaseSync`，启动时自动建表并从 JSON 种子数据初始化
- 连接并发：单进程 Node 服务；WAL 模式（`PRAGMA journal_mode = WAL`）
- 字符集：UTF-8
- 时间：ISO 8601 字符串

## 2. 表结构

### 2.1 `fan_questions`（问题）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | TEXT PK | 问题 ID，如 `q1` |
| `title` | TEXT NOT NULL | 问题标题 |
| `category` | TEXT | 分类 |
| `author` | TEXT | 作者昵称 |
| `excerpt` | TEXT | 列表摘要 |
| `likes` | INTEGER | 赞同数 |
| `comments` | INTEGER | 评论数 |
| `status` | TEXT | `published` 已发布 / `pending` 待审核 |
| `time` | TEXT | 创建时间（ISO） |
| `data` | TEXT JSON | 扩展字段：`tags`、`detail`、`feed_order`、`is_feed`、`feed_from`、`images`、`discuss`、`feed_author`、`collects`、`answer_count`、`follow_count`、`view_count` |

`data.feed_author` 结构：

```json
{ "seed": 2, "avatar": "images/avatars/qingye.svg", "followerText": "", "verified": false }
```

### 2.2 `fan_answers`（回答）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | TEXT PK | 回答 ID，如 `a1` |
| `question_id` | TEXT | 关联 `fan_questions.id` |
| `question_title` | TEXT | 冗余的问题标题 |
| `author` | TEXT | 作者昵称 |
| `excerpt` | TEXT | 列表摘要 |
| `likes` | INTEGER | 赞同数 |
| `status` | TEXT | `published` / `pending` |
| `time` | TEXT | 创建时间（ISO） |
| `data` | TEXT JSON | `content`（HTML 全文）、`author_bio`、`avatar`、`avatar_seed`、`verified`、`collects`、`comment_count`、`listeners` |

### 2.3 `fan_users`（用户）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | TEXT PK | 用户 ID，如 `u1` |
| `name` | TEXT NOT NULL | 昵称 |
| `bio` | TEXT | 简介 |
| `posts` | INTEGER | 发布数 |
| `followers` | INTEGER | 粉丝数 |
| `status` | TEXT | `normal` / `banned` |
| `reg_time` | TEXT | 注册日期 |
| `data` | TEXT JSON | 预留扩展字段（如头像种子） |

### 2.4 `fan_comments`（评论）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | INTEGER PK AUTOINCREMENT | 自增主键 |
| `answer_id` | TEXT | 关联 `fan_answers.id` |
| `name` | TEXT | 评论者昵称 |
| `text` | TEXT | 评论内容 |
| `time` | TEXT | 评论时间（ISO） |

### 2.5 `fan_admins`（管理员账号）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `username` | TEXT PK | 管理员账号 |
| `password_hash` | TEXT NOT NULL | SHA-256 哈希（`yu-admin:` 前缀） |
| `created_at` | TEXT | 创建时间 |

种子账号：`admin` / `123456`（仅用于课程演示，登录后可注册新管理员）。

### 2.6 `fan_accounts`（前台登录账号）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `account` | TEXT PK | 手机号或邮箱 |
| `name` | TEXT | 显示昵称 |
| `password_hash` | TEXT | 密码 SHA-256 哈希；验证码创建时可为空 |
| `phone` | TEXT | 手机号 |
| `email` | TEXT | 邮箱 |
| `created_at` | TEXT | 创建时间 |

前台登录/注册使用该表；密码只在服务端哈希存储，前端不保存密码。

## 3. 关联关系

- `fan_answers.question_id` → `fan_questions.id`：问题详情/回答列表按问题查询；
- `fan_comments.answer_id` → `fan_answers.id`：回答详情/问题详情展示评论；
- `fan_questions.data.feed_order` 控制首页信息流顺序；
- 后台问题编辑直接修改 `fan_questions`，前台 `/api/feed` 会读取同一张表（前后台联动）；
- 后台回答编辑直接修改 `fan_answers.data.content`，前台 `/api/answers/:id` 会同步；
- 后台用户管理修改 `fan_users`，前台用户主页仍使用 `data/user.json` 的展示资料（用户资料展示与后台管理账号分离）。

## 4. 测试数据

由 `server.js` 首次启动从以下文件导入：

| 文件 | 导入内容 | 条数 |
| --- | --- | --- |
| `data/admin.json` | fan_questions / fan_answers / fan_users 种子 | 15 / 12 / 10 |
| `data/feed.json` | 首页卡片、热议条、作者与配图 | 8 条（q1–q8） |
| `data/answers.json` | q1–q8 回答全文、评论、问题统计 | 8 组 |
| `data/question_detail.json` | q1 问题详情、浏览数、标签 | 1 组 |
| `fan_comments`（由 answers.json 导入） | 回答评论 | 18 条 |

> 说明：首次启动的种子数据为 15 条问题；后续通过后台管理新增了 2 条演示数据（`q-1797572969200`「答辩演示：前后端联调测试问题」、`q-1797575866738`「1」），因此当前数据库与导出 SQL 中 `fan_questions` 共 17 条。

当前导出 SQL 的数据量：

- `fan_questions`：17（15 条种子 + 2 条后台新增演示数据）
- `fan_answers`：12
- `fan_users`：10
- `fan_comments`：18
- `fan_admins`：1（admin）
- `fan_accounts`：0（首次登录/注册时创建）

## 5. 重建数据库

### 方式一：由服务端自动建库

```bash
# 删除旧库（可选）
rm -f data/yu.db data/yu.db-shm data/yu.db-wal

# 启动服务，自动建表并导入种子数据
node server.js
```

### 方式二：由 SQL 文件恢复

```bash
sqlite3 data/yu.db < database/yu.sql
```

> 如果本机没有 `sqlite3` 命令行，可直接使用方式一；服务端会在首次启动时用同样的种子数据建库。

## 6. 后台与鉴权数据流

1. 管理员登录：`POST /api/admin/login` → 校验 `fan_admins.password_hash` → 签发 HMAC token（2 小时）；
2. 管理接口：`Authorization: Bearer <token>` → `requireAdmin()` 校验签名与过期时间 → 未登录返回 401；
3. 三实体 CRUD：直接操作 SQLite 表；统计接口实时 `COUNT` + 近 7 天分组；
4. 前台接口：读取同一张 `fan_questions` / `fan_answers` 表，因此后台修改会在前台下一轮请求中生效；
5. 数据库文件与 `.env`（LLM Key）均不提交到 Git；提交的是 `database/yu.sql`、JSON 种子与源代码。
