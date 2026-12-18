# agents.md · 彧（yù）项目规则

## 开发者信息

| 项目 | 信息 |
| --- | --- |
| 姓名 | 樊博 |
| 学号 | 24002120314 |
| 学校 | 大连东软信息学院 |
| 课程 | 高级网页设计 I |
| 项目 | 彧（yù）· 移动端知识问答社区 |

## 命名约定

- 新增类名、CSS 变量、组件函数、页面模块顶层函数/状态变量以 `fan` 开头（樊博的「樊」），例如 `.fan-feed-item`、`--fan-primary`、`fanAvatar()`、`fanRenderInitial()`。
- 页面元素 `id` 同样使用 `fan` 前缀（小驼峰），例如 `fanFeedList`、`fanAdminView`、`fanHomeTabs`。
- 函数内部的循环变量、临时局部变量保持短语义名，避免为了前缀牺牲可读性。
- 数据库表统一以 `fan_` 开头，例如 `fan_questions`、`fan_answers`、`fan_users`、`fan_comments`、`fan_admins`、`fan_accounts`。
- 页面级类名使用 `fan-` + 页面缩写 + BEM 语义，例如 `.fan-me-token`、`.fan-ai-suggest`。
- 文件与目录一律使用英文小写；HTML、CSS、JS 文件头注释写明姓名、学号、日期。
- 数据字段使用小驼峰，例如 `imageCaptions`、`followerText`、`targetType`。

## 目录约定

- `index.html` 首页；`ai.html` 看山；`publish.html` 发布；`notification.html` 消息；`mine.html` 我的。
- `css/base.css` 设计 Token 与重置；`css/layout.css` 画布/头部；`css/components.css` 公共组件；`css/zhihu.css` 五个一级页的共享组件；`css/pages/` 页面样式。
- `js/utils.js` 工具函数；`js/api.js` Mock 接口封装；`js/components.js` 公共组件；`js/pages/` 页面逻辑。
- `data/` 存放 Mock JSON；`images/` 存放本地图标、头像与插画；不得引用 CDN 或网络字体。

## 代码风格

- 仅使用原生 HTML5 / CSS3 / JavaScript ES6+，不引入 Vue、React、jQuery、Bootstrap 等框架或 UI 库。
- 页面统一通过 `fanInitPage()` 生成头部与底部导航；交互使用事件委托，数据通过 `fetch` 读取 `data/*.json`。
- 所有用户内容渲染前必须经过 `fanEscapeHtml()`；localStorage 读写使用 `fanStorage` 封装。
- 动画统一使用 `cubic-bezier(0.4, 0, 0.2, 1)` 曲线，并适配 `prefers-reduced-motion`。
- 所有页面必须设置移动端 `viewport`，画布宽度 430px（对应参考截图 1280×2832 / 3）。

## 资源约定

- 图片、图标、字体全部本地化；图标优先使用 `js/components.js` 中的内联 SVG。
- 禁止使用 CDN；禁止使用带文字的截图充当页面图片；页面文字一律由 HTML + CSS 实现。
- 参考截图仅用于比对，不直接作为页面素材；照片类内容用本地 SVG 插画近似重绘。

## 当前还原范围（2026-12-02）

- 已按知乎暗色截图逐页还原：首页、看山、发布、消息、我的。
- 首页内置热榜 / 故事 / 知识三个频道视图，数据来自 `data/channels.json`，频道样式在 `css/pages/channels.css`。
- 回答内部详情页 `answer.html` 已按截图重做；首页所有问题卡（`feed.json` 中 `answerDetail: true`）点击进入各自的回答详情，数据来自 `data/answers.json`，按 URL 的 `id` 读取。
- 后端采用路径 A：`server.js`（Node 24 内置 `node:sqlite`，零依赖）；前台 `/api/feed|questions|answers`，后台 `/api/admin/*`，登录 `/api/auth/*`，LLM `/api/ai/chat`；数据库种子在 `data/admin.json`，SQL 导出在 `database/yu.sql`。
- 登录页包含 canvas 图形验证码与独立 `register.html`；后台演示账号 `admin / 123456`；LLM Key 只放在 `.env`（Git 忽略），示例见 `.env.example`。
- 文档：`docs/24002120314-fanbo-prompt.md`、`docs/24002120314-fanbo-interface.md`、`docs/24002120314-fanbo-database.md`、`docs/screenshots/`；页面统一引用 `css/fanbo.css`。
- 全站固定暗色；底栏为「首页 / 看山 / + / 消息 / 我的」。
- 后台管理 `admin.html`：管理员登录/注册与 token 拦截、问题/回答/用户三实体 CRUD + 搜索分页、Canvas 仪表盘；数据存 SQLite（`data/yu.db`），演示账号 `admin / 123456`。
- 系统状态栏和底部手势条属于手机系统，不纳入网页。
- 其余二级页面（发现、问题详情、回答详情、登录、设置等）沿用现有结构，后续按新增参考截图继续对齐。
