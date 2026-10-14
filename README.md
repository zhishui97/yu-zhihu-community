# 彧（yù）· 移动端知识问答社区

> 有文采，谈高雅 —— 一个模仿知乎 App 的移动端问答社区，使用**原生 HTML5 / CSS3 / JavaScript（ES6+）**从零构建。

本项目为大连东软信息学院《高级网页设计 I》期末试题作品，全程未使用任何第三方库或框架（无 Bootstrap、jQuery、Vue、React、Tailwind），所有资源（图标、字体、插画）均本地化。

---

## 目录

- [1. 项目介绍](#1-项目介绍)
- [2. 技术架构](#2-技术架构)
- [3. 安装运行指南](#3-安装运行指南)
- [4. 目录结构](#4-目录结构)
- [5. 接口文档](#5-接口文档)
- [6. Git 提交规范](#6-git-提交规范)
- [7. 开发者信息](#7-开发者信息)
- [8. 功能清单](#8-功能清单)
- [9. 设计系统](#9-设计系统)
- [10. 素材本地化说明](#10-素材本地化说明)

---

## 1. 项目介绍

**项目名称**：彧（yù），寓意"有文采、谈吐高雅"。

**项目背景**：知乎作为国内头部知识问答社区，其移动端的信息流、问答互动、个人中心等设计极具代表性。本作品以知乎 App 为原型，用原生前端技术完整还原其核心体验。

**项目目标**：

- 用原生三件套完成一个结构完整、交互流畅、视觉精致的移动端问答社区（12 个页面）；
- 通过 `fetch` 请求本地 Mock JSON 接口，模拟真实前后端交互；
- 通过 `localStorage` 实现登录状态、夜间模式、点赞记录等状态持久化；
- 践行"设计 Token + BEM 命名 + ES6 模块化"的工程化实践；
- 覆盖下拉刷新、无限滚动、点赞粒子动画、骨架屏等 13 个有意义的交互效果。

## 2. 技术架构

| 层次 | 技术 | 说明 |
| --- | --- | --- |
| 结构 | HTML5 | 语义化标签，`<main>`/`<nav>`/`<article>`/`<section>`，移动端 viewport |
| 样式 | CSS3 | 设计 Token（CSS 变量）、Flex/Grid 布局、毛玻璃 `backdrop-filter`、细腻多层阴影、12/16/24px 圆角、`cubic-bezier(0.4, 0, 0.2, 1)` 动效曲线 |
| 逻辑 | JavaScript ES6+ | `<script type="module">` 模块化，按页面拆分，统一入口封装 |
| 数据 | fetch + JSON Mock | `data/` 目录下 7 个 JSON 模拟后端接口，`js/api.js` 统一封装、错误处理、内存缓存、模拟网络延迟 |
| 存储 | localStorage | 登录状态 `fan_user`、夜间模式 `fan_theme`、个人资料 `fan_profile`、点赞 `fan_liked`、搜索历史 `fan_search_history`、已发布内容 `fan_my_posts` 等 |
| 图标 | 内联 SVG | 全部图标为手写内联 SVG（描边风格），头像为 SVG 渐变字头像；无图标字体文件、无网络字体 |

**依赖**：零依赖，浏览器原生能力即可运行。

## 3. 安装运行指南

### 环境要求

- 任意现代浏览器（Chrome / Edge / Safari / Firefox）
- 任选其一的本地静态服务器（**必须**，因为 `fetch` 无法直接读取 `file://` 协议文件）

### 方式一：VS Code Live Server（推荐）

1. 安装 VS Code 插件 **Live Server**；
2. 在 VS Code 中打开本项目根目录；
3. 右键 `index.html` → **Open with Live Server**（默认 http://127.0.0.1:5500/）。

### 方式二：Python 内置服务器

```bash
# 进入项目根目录
cd yu

# Python 3
python -m http.server 8080

# 或 Python 2
python -m SimpleHTTPServer 8080
```

浏览器访问 <http://localhost:8080> 即可。

> ⚠️ 请勿直接双击 HTML 文件（`file://` 协议）打开，页面会显示友好的错误提示引导你使用本地服务器。

### 开源托管（GitHub / Gitee 公开仓库）

```bash
git remote add origin <你的仓库地址>
git push -u origin main
```

托管后可通过 GitHub Pages / Gitee Pages 直接预览（纯静态站点，无需构建）。

### 演示入口

- 登录页支持验证码登录（演示验证码 **123456**）与密码登录（手机号 / 邮箱 + 正则校验），也可点击**「随便逛逛（游客模式）」**直接进入；
- 后台管理页（`admin.html`）未登录时提供**「以管理员身份体验」**入口，一键进入后台；
- 发布页的 **AI 润色** 为本地规则模拟（优化标点、替换口语词），提交后内容写入 `localStorage`，可在回答详情页「我的回答」中查看。

## 4. 目录结构

```
yu/
├── index.html                 # 首页（一级页面）：搜索入口 + 推荐流（对齐知乎首页结构）
├── explore.html               # 发现/栏目首页（二级页面）：活动轮播 + 推荐/热榜/圆桌/盐选/分类
├── question.html              # 问题详情页（三级页面）：回答列表/展开折叠/评论
├── answer.html                # 回答详情/写回答页（三级页面）：富文本 + 底部输入栏
├── mine.html                  # 我的（个人中心）
├── settings.html              # 个人设置（昵称/头像/简介/夜间模式/退出登录）
├── admin.html                 # 后台管理（统计卡片/内容审核/用户管理）
├── login.html                 # 登录/注册（表单正则验证）
├── publish.html               # 发布问题/回答（AI 润色）
├── notification.html          # 消息通知（分类 Tab + 已读状态）
├── search.html                # 搜索结果页（实时过滤 + 搜索历史）
├── user.html                  # 用户主页（动态/回答/提问）
├── css/
│   ├── base.css               # 重置、设计 Token、CSS 变量、关键帧
│   ├── layout.css             # 布局样式（手机模拟框/吸顶头部）
│   ├── components.css         # 公共组件（卡片、按钮、导航、模态框等）
│   └── pages/                 # 各页面独立样式（12 个文件）
├── js/
│   ├── utils.js               # 工具函数（防抖节流、格式化、主题等）
│   ├── api.js                 # 接口封装（fetch + 缓存 + 错误处理）
│   ├── components.js          # 公共组件（底部导航、头部、弹窗、点赞等）
│   └── pages/                 # 各页面逻辑（12 个文件）
├── data/                      # Mock 数据接口（7 个 JSON）
│   ├── feed.json              # 首页推荐流
│   ├── categories.json        # 栏目分类（推荐/热榜/圆桌/盐选/分类）
│   ├── questions.json         # 问题列表（搜索用）
│   ├── question_detail.json   # 问题详情 + 回答列表
│   ├── user.json              # 用户信息（我的 + 他人主页）
│   ├── notifications.json     # 消息通知
│   └── admin.json             # 后台管理数据
├── images/
│   └── icons/
│       ├── logo.svg           # 彧 Logo
│       └── sprite.svg         # SVG 图标雪碧图（参考用）
├── README.md
└── .gitignore
```

## 5. 接口文档

所有接口均为**本地 Mock 接口**，统一返回格式：

```json
{
  "code": 0,
  "message": "ok",
  "data": { }
}
```

`code = 0` 表示成功，非 0 表示失败。`js/api.js` 统一处理错误并返回 `data` 字段（Promise）。

| # | 接口 URL | 方法 | 说明 | 使用页面 |
| --- | --- | --- | --- | --- |
| 1 | `data/feed.json` | GET | 首页推荐流（12 条问题卡片） | index.html |
| 2 | `data/categories.json` | GET | 栏目分类：推荐 / 热榜 / 圆桌 / 盐选 / 分类 | explore.html |
| 3 | `data/questions.json` | GET | 问题列表（14 条，搜索结果用） | search.html |
| 4 | `data/question_detail.json` | GET | 问题详情（问题信息 + 3 条富文本回答 + 评论） | question.html、answer.html |
| 5 | `data/user.json` | GET | 用户信息（我的资料 + 他人主页资料） | mine.html、user.html |
| 6 | `data/notifications.json` | GET | 消息通知（12 条，5 种类型） | notification.html |
| 7 | `data/admin.json` | GET | 后台数据（统计 + 待审核内容 + 用户） | admin.html |

**返回数据示例**（`data/feed.json`）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": "q1",
        "title": "有哪些值得长期坚持的习惯，能让人悄悄变好？",
        "excerpt": "早睡早起是最被低估的复利。坚持三个月后你会发现，白天的专注力、情绪稳定性都有肉眼可见的提升……",
        "tags": ["习惯养成", "成长"],
        "likes": 3264,
        "comments": 456,
        "hot": true,
        "author": { "name": "林深", "bio": "心理学硕士" },
        "avatarSeed": 2,
        "time": "2026-10-09T21:30:00"
      }
    ]
  }
}
```

## 6. Git 提交规范

本项目遵循**约定式提交（Conventional Commits）**规范：

```
<type>: <subject>
```

| type | 含义 |
| --- | --- |
| `feat` | 新功能 / 新页面 |
| `fix` | 修复问题 |
| `docs` | 文档变更 |
| `style` | 样式调整（不影响逻辑） |
| `refactor` | 重构 |
| `perf` | 性能优化 |

**本项目实际提交历史示例**（`git log --oneline`，共 19 次）：

```bash
feat: 初始化项目结构与设计 Token
feat: 公共组件库与工具函数
feat: Mock 数据接口
feat: 首页 feed 流布局与轮播图
feat: 添加下拉刷新与无限滚动
feat: 完成发现页分类 Tab
fix: 修复点赞图标尺寸与切换渲染
feat: 完成问题详情页
feat: 完成回答详情与写回答页
feat: 完成个人中心页
feat: 完成个人设置与夜间模式
feat: 完成登录注册与表单验证
feat: 完成发布页与 AI 润色
feat: 完成消息通知页
feat: 完成搜索结果页
feat: 完成用户主页
feat: 完成后台管理页
docs: 完善 README
fix: 修复弹窗挂载层遮挡整页点击
```

**提交时请使用 `git log --oneline` 查看完整提交历史（本项目不少于 10 次提交）。**

## 7. 开发者信息

| 项目 | 信息 |
| --- | --- |
| 开发者 | 樊博 |
| 学号 | 24002120314 |
| 班级 | ________（请补充实际班级） |
| 学校 | 大连东软信息学院 |
| 课程 | 高级网页设计 I |
| 项目名称 | 彧（yù） |

## 8. 功能清单

### 页面（12 个，全部完成）

1. **index.html 首页**：顶部搜索栏、推荐流问题卡片、下拉刷新、无限滚动、点赞动画、骨架屏（结构对齐知乎首页：搜索 + 信息流，不含轮播）；
2. **explore.html 发现**：顶部活动轮播图（纯 CSS/SVG 绘制，自动播放 + 手动滑动）、推荐/热榜/圆桌/盐选/分类五个 Tab（切换动画）、搜索过滤、空状态；
3. **question.html 问题详情**：问题标题/描述、关注按钮、回答列表、回答展开/折叠、点赞、评论展开、返回顶部；
4. **answer.html 回答详情/写回答**：完整富文本（标题/段落/引用/代码块）、底部写回答输入框（可发布）；
5. **mine.html 我的**：登录/游客双态资料卡、提问/回答/收藏三个 Tab、设置与后台管理入口、关于弹窗、退出登录确认；
6. **settings.html 个人设置**：修改昵称/头像/简介、主题三档切换（浅色/深色/跟随系统，localStorage 持久化）、消息通知设置、清除缓存、退出登录；
7. **admin.html 后台管理**：数据统计卡片、内容审核、用户管理（div + flex/grid 实现表格，无 `<table>`）、搜索、删除确认模态框；
8. **login.html 登录/注册**：手机号/邮箱登录、正则表单验证、登录状态 localStorage 模拟；
9. **publish.html 发布**：标题/内容/分类/话题、AI 润色（本地规则：优化标点、替换口语词）、发布确认模态框、写入 localStorage；
10. **notification.html 消息通知**：赞/评论/关注/系统四类 Tab、未读数与底部导航角标联动、单条标记已读、全部已读；
11. **search.html 搜索结果**：实时过滤问题列表、关键词高亮、搜索历史、热门搜索；
12. **user.html 用户主页**：其他用户动态、回答、提问、关注互动。

### JavaScript 交互效果（13 个，全部完成）

1. 底部导航 Tab 切换（点击高亮，切换页面）；
2. 下拉刷新（首页触摸下拉触发弹性刷新动画，重新请求数据）；
3. 无限滚动加载（IntersectionObserver 监听哨兵元素，自动加载下一页）；
4. 点赞动画（心形放大变色、数字 +1、粒子迸发效果）；
5. 评论展开/折叠（"展开更多评论"显示隐藏内容）；
6. 夜间模式切换（全局 CSS 变量切换 + localStorage 持久化 + 跟随系统 prefers-color-scheme）；
7. 搜索实时过滤（防抖 + 关键词 `<mark>` 高亮）；
8. 表单验证（登录/注册手机号、邮箱、密码正则校验 + 错误抖动）；
9. 骨架屏加载（灰色流光占位块）；
10. 轮播图（自动轮播 + 触摸手动滑动 + 圆点指示器）；
11. 返回顶部按钮（滚动一定距离后显示，平滑滚动）；
12. 模态框（发布确认、删除确认、头像选择、关于我们等）；
13. AI 润色模拟（优化标点、替换口语词、中英文间距，展示修改建议）。

## 9. 设计系统

- **设计 Token**：颜色、字体、间距、圆角、阴影、动效曲线全部通过 CSS 变量定义，命名以 `--fan-` 开头，位于 `css/base.css`；
- **布局**：移动端优先，最大宽度 750px 居中，桌面端自动出现手机边框；
- **视觉**：毛玻璃（`backdrop-filter`）、细腻多层阴影、12/16/24px 圆角、线性渐变点缀、清晰排版层级；
- **动效**：统一 `cubic-bezier(0.4, 0, 0.2, 1)` 曲线，按钮按压反馈、卡片悬浮、点赞粒子、下拉刷新弹性动画；
- **暗黑模式**：CSS 变量一键切换，平滑过渡，支持 `prefers-color-scheme` 与手动开关；
- **状态设计**：骨架屏、空状态、错误状态（含重试）、加载状态、成功提示全覆盖；
- **无障碍**：语义化标签、`aria-label`、键盘焦点样式、`aria-pressed` 状态、`prefers-reduced-motion` 适配；
- **性能**：请求内存缓存、防抖节流、懒加载图片、事件委托。

## 10. 素材本地化说明

本项目**零网络资源**：

- **图标**：全部为手写内联 SVG（24×24 描边风格，共 54 个），无需图标字体；`images/icons/sprite.svg` 提供雪碧图版本，可通过 `<svg><use href="images/icons/sprite.svg#i-home"/></svg>` 引用；
- **头像**：由 `js/components.js` 中的 `fanAvatar()` 动态生成——8 套低饱和渐变配色 + 姓名首字，确定性渲染，无需图片文件；
- **插画**：轮播图、空状态、成功对勾等均为内联 SVG / 纯 CSS 绘制；
- **字体**：使用系统字体栈（PingFang SC / HarmonyOS Sans SC / Microsoft YaHei），无网络字体请求。

因此项目**无需下载任何素材**，克隆后即可直接运行。

---

*彧（yù）· 用原生三件套，写有文采的代码。*
