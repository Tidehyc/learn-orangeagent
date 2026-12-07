# Learn OrangeAgent — 设计说明书

- **日期**：2026-12-07
- **项目目录**：`/home/tide/Projects/Agent/learn-orangeagent`（独立目录/独立仓库，保持 `../orangeagent` 100% 纯 Rust）
- **参考标杆**：[learn.shareai.run](https://learn.shareai.run/)（Learn Claude Code）
- **状态**：Ready for Approval（已通过 Builder Check 并更新）

---

## 1. 意图与定位（Intent & Why）

打造一个面向 AI Coding Agent 工程师与 Rust 开发者的交互式源码学习网站 **Learn OrangeAgent**：

1. **硬核源码教学**：用纯 Rust 编写、全仓 `#![forbid(unsafe_code)]`、单二进制 `12.7 MB` / 冷启动 `< 3 ms` 的 `OrangeAgent` 作为**精炼可通读的教学版**，通过 **14 课核心机制**展示从 0 到 1 构建生产级 Coding Agent 的完整工程演进。
2. **工业源码对照**：借鉴 `learn.shareai.run` 的“教学版 → Claude Code 生产源码”结构，本网站在每课底部提供 **「深入 Codex CLI (`codex-rs`) 源码对照」** 折叠区——两者同为纯 Rust 实现（`ratatui` 内联 TUI、Landlock/Seccomp/Seatbelt 原生沙箱、Tokio 流式引擎、MCP），形成全网稀缺的 Rust Coding Agent 双视角深度对照。
3. **个人工程作品集**：直接可挂在 GitHub 与简历上，通过真实的 Git Commit Diff 演进与独立的 **Eval Lab（评测驱动演进看板）**，让面试官与技术同行一眼看到真实架构取舍、量化基准（SWE-bench Pass@1 `30% → 50%`、Prompt Cache `88.4%`、压缩 Token `-52.9%` 等）与系统级工程深度。

---

## 2. 目标、非目标与反目标（Goals, Non-Goals & Anti-Goals）

### Goals
- **14 课递进主线（`s01`–`s14`）**：按 5 大架构层组织，每课聚焦 1 个核心工程机制，均映射 `../orangeagent` 的真实 Git Commit 里程碑。
- **每课定制交互步进器**：每课正文上方配备可单步/自动播放的交互式架构流程图 + 实时内部状态面板（如 `messages[]`、并发批次队列、4 断点缓存命中区、Landlock/Seccomp 跳板流程、Shadow-Git 树节点等）。
- **真实 Git Diff 对比（Compare）**：支持任意两课（`s01`–`s14`）对比，展示 LOC/Crate/Tool 增量与语法高亮的 `Unified` / `Split` Rust 源码 Diff。
- **Codex CLI (`codex-rs`) 源码对照**：每课 `Learn` 标签页底部均提供可展开的 `Dive into Codex CLI Source` 抽屉，列出 `openai/codex` 对应模块路径、核心架构对比与设计取舍。
- **独立 Eval Lab 页面**：可视化呈现 `v0 → v3` 评测驱动演进（EDD）时间线、真实量化指标前后对照，以及六大开源 Coding Agent（`Pi` / `CodeFlow` / `Codex` / `OpenCode` / `Claude Code` / `OrangeAgent`）横向取舍矩阵。
- **高质量开发者体验**：支持 Light / Dark 双主题切换、macOS 终端风格代码块、静态导出极速加载、SEO/OpenGraph 友好。

### Non-Goals（v1 不做）
- 不做浏览器内真实调用 LLM API 或在线运行 Rust 沙箱（无后端、无 API Key 输入、无用户登录）。
- 不做单独的“模拟运行（Simulate）”空占位页（避免像参考站点那样出现“暂不可用”的空 Tab）；所有动态演示收敛在每课顶部定制交互步进器中。
- v1 不翻译全量英文正文（仅构建 `/zh/` 路由与 i18n 字典骨架，英文切页标注“Coming Soon”或留待 v2 批量翻译）。
- 不做额外维护的一套精简玩具 Rust 代码（直接以 `../orangeagent` 真实 Commit 为唯一源码源）。

### Anti-Goals（绝对要避免的失败形态）
- **不要直接倾倒原始笔记**：`orangeagent-notes/` 中的 27 篇个人笔记和 `简历与面试复盘.md` 包含个人求职话术与冗余步骤，必须提炼重组为面向公开读者的 14 课高质量技术教程，**绝不泄露个人简历/面试私有材料**。
- **不要在 Compare / Code 页倾倒整个仓库**：每个 Commit 包含数十个文件，必须按课程策划的**精选核心文件（每课 2–4 个关键 `.rs` 文件）**展示与对比，保证可读性与静态产物体积可控。
- **不要污染 `../orangeagent` 主仓**：所有前端代码、构建脚本与生成数据全部留在 `/home/tide/Projects/Agent/learn-orangeagent`。

---

## 3. 约束条件（Constraints）

1. **仓库隔离与独立部署**：网站位于 `/home/tide/Projects/Agent/learn-orangeagent`。构建脚本 `scripts/extract-git-data.mjs` 在本地读取 `../orangeagent` 的 Git 历史并生成静态快照 JSON 提交到 `learn-orangeagent` 仓库内（`src/data/generated/`），确保部署到 Vercel / Cloudflare Pages / GitHub Pages 时**无需在 CI 环境中额外拉取 `orangeagent` 仓库**。
2. **纯静态导出**：Next.js 配置 `output: 'export'`，不依赖 Node 运行时服务端渲染，可直接托管在任意静态托管平台。
3. **品牌与视觉一致**：品牌名定为 **Learn OrangeAgent**（与 `Tidehyc/orangeagent` 及 `orangeagent` CLI 一致），主视觉采用 OrangeAgent 暖橙品牌色（`#f97316` / `#ea580c`）搭配 5 大架构层专属色。
4. **内容真实性与上游源码校验**：
   - 所有 OrangeAgent 代码快照、LOC 统计、评测数据均严格源自 `../orangeagent` Git 历史与 `../orangeagent-notes/评测/` 实测记录，禁止编造数据。
   - 所有 14 课的 **「深入 Codex CLI (`codex-rs`) 源码对照」** 必须锁定一个真实的 `openai/codex` 上游 Commit SHA（在实现准备阶段拉取/核对 `openai/codex` 源码），确保每课引用的 `codex-rs/...` 文件路径、核心 `struct`/`fn` 符号名与 GitHub 源码直链 100% 经过实仓校验。

---

## 4. 技术方案选型（Approaches）

我们评估了三种可行方案：

| 方案 | 架构描述 | 核心权衡 |
| :--- | :--- | :--- |
| **方案 A（已选定）** | **Next.js App Router (`output: 'export'`) + Tailwind CSS + Shiki + 构建期 Git 快照脚本** | 与 `learn.shareai.run` 同栈，React 全量接管 14 个定制步进器、Unified/Split Diff、Eval 图表与持久侧边栏状态，同时每课输出完整预渲染 HTML + SEO 元信息。JS 体积略大于 Astro，但静态导出在 CDN 首屏极快。 |
| 方案 B | Astro + React Islands + MDX + Tailwind CSS | 正文零 JS 极致轻量；但跨组件状态（持久侧边栏、主题切换、URL 参数驱动的 Compare 视图与多 Tab 联动）在 Astro/React 边界间胶水代码较多。 |
| 方案 C | Vite + React SPA + React Router | 本地 HMR 最快；但缺乏单课预渲染 HTML 与 OpenGraph 卡片，不利于公开传播与简历作品集展示。 |

**选定结论**：采用 **方案 A**（用户已确认）。

---

## 5. 核心设计（Architecture & Content Design）

### 5.1 站点路由与全局导航（预留 i18n 结构）

根目录 `/` 自动重定向至 `/zh/`（未来扩英文时增加 `/en/` 字典与内容即可）：

- `/zh/` — **首页**
  1. **Hero**：`Learn OrangeAgent` 主标题、副标题（*“从 0 到 1 用纯 Rust 构建生产级 Coding Agent，并对照 OpenAI Codex CLI 深入每个底层机制”*）、核心硬核徽章（`12.7 MB` 单二进制 · `< 3 ms` 冷启动 · `#![forbid(unsafe_code)]` · `SWE-bench 50%`）、CTA 按钮（`开始学习 -> /zh/timeline/` & `查看评测演进 -> /zh/eval/`）。
  2. **The Core Pattern**：展示 OrangeAgent 精炼 ReAct 循环 Rust 片段（macOS 终端框）与核心工程哲学（*“表面极简如 Pi，底盘坚固如 CodeFlow & Codex”*）。
  3. **Live Message & Batch Visualizer**：首页互动演示组件，展示一轮多工具请求如何拆分为 `Parallel([read, grep]) → Sequential([edit])` 并伴随 `SteerQueue` 注入。
  4. **Learning Path（14 课网格）**：3 列卡片网格（`s01`–`s14`），每张卡片展示课号、架构层色标、该里程碑累计 Rust LOC、标题与一句话核心机制。
  5. **5 Architectural Layers**：按 5 个正交架构层分组汇总 14 课。
- `/zh/timeline/` — **演进时间线**：纵向编号路线图，带累计 Rust LOC 进度条、所属 Phase/Crate 标签与对应 Commit SHA。
- `/zh/layers/` — **架构分层视图**：`L1`–`L5` 五大架构层与 7 个 Rust Crate（`ai` / `core` / `context` / `sandbox` / `spine` / `harness` / `cli`）映射关系总览。
- `/zh/compare/` — **版本演进对比**：双下拉选择器（任意选 `s01`–`s14` 的 A 与 B），支持 URL 查询参数（如 `?a=s02&b=s08`）；展示 LOC / Crate / 工具数变化、核心文件变化列表，以及 `Unified` / `Split` 双模式语法高亮 Rust Diff 视图。
- `/zh/eval/` — **Eval Lab（评测驱动演进 & 横向取舍）**：
  - `v0 → v1 → v2 → v3` 评测驱动演进时间线（每次暴露瓶颈 → Commit 改造 → 复验净收益）。
  - 核心实测 KPI 卡片与前后对照可视化图表（SWE-bench Pass@1 `30.0% → 50.0%`、Prompt Cache `88.4%`、压缩输出 Token `-61.7%` / 强制压缩输入 `-52.9%`、`<recovery_drift>` `33.3% → 100%`、BurstGPT 后台 P95 `-59.9%`、LongMemEval-S Hybrid R@1 `58.2% → 68.6%`）。
  - **六大开源 Coding Agent 横向取舍矩阵**（`Pi` / `CodeFlow` / `Codex` / `OpenCode` / `Claude Code` / `OrangeAgent`）及六大高频架构取舍折叠卡片。
- `/zh/lessons/[slug]/` — **单课详情页**（`s01`–`s14`）：
  - **左侧持久导航栏**：按 5 个色标架构层分组列出全部 14 课，高亮当前课程。
  - **课程头部**：课号徽章、架构层标签、标题、副标题、里程碑 Commit SHA（可链至 GitHub）、累计 LOC、新增核心符号与一句话核心洞察。
  - **顶部定制交互步进器**：每课专属的交互式 SVG/HTML 架构流程图 + 实时状态面板，支持 `Reset` / `Prev` / `Auto-play` / `Next` 与步数指示点。
  - **3-Tab 内容区**：
    1. **Learn**：进度面包屑、**问题场景（The Problem）**、**架构方案（The Solution）**、**Rust 关键实现走读（How It Works，含 C++/Go 类比与防踩坑提示）**、**相对上一课的变化（Changes from sXX）**、**动手验证（Try It：`cargo test` / CLI 命令）**、以及底部可展开的 **「深入 Codex CLI (`codex-rs`) 源码对照」** 抽屉。
    2. **Code**：该里程碑精选核心 Rust 源文件切换器（macOS 终端框 + 行号 + Shiki Rust 语法高亮 + 复制按钮 + 跳转 GitHub Commit 链接）。
    3. **Deep Dive**：执行数据流摘要、核心类型/Trait 契约表、以及可折叠的 **设计取舍（Design Decisions）** 手风琴。

**顶部全局导航栏**：
- 左侧：品牌 Logo + `Learn OrangeAgent`
- 中右：`Timeline` · `Layers` · `Compare` · `Eval Lab` · 语言切换（`中文` / `EN (Soon)`）· Light/Dark 切换 · GitHub 仓库链接（`https://github.com/Tidehyc/orangeagent`）

---

### 5.2 14 课课程蓝图与严格时间单调 Git Commit / Codex 映射表

> **架构师决策（已修正）**：14 课 Commit 严格按 `orangeagent` Git 历史时间线单调递增（`0722a3d → 8e6b456`），确保 Timeline 累计 Rust LOC 严格单调上升、Compare 不会出现倒退删代码；`v0.1.0` 之后的评测驱动加固 Commit（`aba900f` 弹性池、`f8386fa` edit 熔断与 Hybrid 改写、`6f07a1a` CJK FTS5 与 `hard_constraints`、`8490c91` Level-1 `micro_compact` 与 `inspected_anchors` 等）统一归入 **Eval Lab（`v0 → v3 → v4`）**，并在对应课程卡片中提供「后续评测演进」跳转徽章。

每课绑定一个真实 `orangeagent` Git Commit，构建脚本据此统计累计 Rust LOC（仅统计 `crates/` 下 `.rs` 源码行）并抽取核心文件：

| 课号 | 架构层 (色标) | 课程标题 | 绑定 Commit (时间单调) | 本课新增/核心聚焦文件 | 定制交互步进器场景 | Codex CLI (`codex-rs`) 对照领域（实现期锁定 Commit 校验路径） |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- |
| `s01` | L1 核心循环 (Blue) | 流式协议地基与确定性 VCR | `0722a3d` | `orangeagent-ai/src/types.rs`, `vcr.rs`, `providers/openai_chat.rs` | SSE 分片增量解析 + VCR 录制/零 Token 回放流 | `codex-rs/core` 流式客户端与 SSE 解析 |
| `s02` | L1 核心循环 (Blue) | ReAct 主循环、工具并发与 SteerQueue | `1f864ff` | `orangeagent-core/src/loop_runner.rs`, `recovery.rs`, `hook.rs` | `[read, read, write]` 分批并发 + 坏 JSON 自愈 + 中途插话 | `codex-rs/core` SQ/EQ 异步事件循环与中断机制 |
| `s03` | L1 核心循环 (Blue) | 6+2 黄金工具集与防盲写守卫 | `d098899` | `orangeagent-harness/src/workspace.rs`, `tools/edit.rs`, `tools/bash.rs` | `ReadFileTracker` 防盲写校验 + 多段模糊匹配 + PGID 终止 | `codex-rs/apply-patch` 与工具调度层 |
| `s04` | L2 存储与调度 (Emerald) | 树状 Append-only JSONL 会话与 CLI 闭环 | `5e115ce` | `orangeagent-spine/src/session.rs`, `orangeagent-cli/src/runner.rs` | 树状父子指针分叉 + 崩溃尾行截断自愈 | `codex-rs/core` Rollout 持久化与恢复 |
| `s05` | L3 上下文与缓存 (Purple) | Anthropic 原生流式、四断点缓存与角色路由 | `29033f3` | `orangeagent-ai/src/providers/anthropic.rs`, `cache.rs`, `router.rs` | 显式 4 断点 `cache_control` 命中 + `thinking.signature` 透传 | `codex-rs/core` Prompt Cache Key 与模型路由 |
| `s06` | L2 存储与调度 (Emerald) | 双池并发调度、SessionLane 与 flock | `29f2712` | `orangeagent-spine/src/scheduler.rs`, `lock.rs` | `OriginPools` 前后台隔离、`BusyPolicy` 排队与 4 阶段停机（附 Eval Lab 弹性池回链） | `codex-rs/core` 任务与并发会话调度 |
| `s07` | L2 存储与调度 (Emerald) | SQLite WAL 派生索引与按需记忆检索 | `683bcab` | `orangeagent-spine/src/sqlite.rs`, `memory.rs` | JSONL 真相源秒级重建 SQLite + FTS5 按需检索（附 Eval Lab CJK/Hybrid 回链） | `codex-rs/state` 本地状态索引 |
| `s08` | L3 上下文与缓存 (Purple) | 缓存优先上下文引擎、30KB 落盘与原子压缩 | `f5fbc02` | `orangeagent-context/src/prefix.rs`, `spill.rs`, `compaction.rs` | FNV-1a 前缀校验 → 30KB 落盘指针 → 75% 原子闭包压缩（附 Eval Lab `micro_compact` 回链） | `codex-rs/core` 上下文截断与压缩策略 |
| `s09` | L4 安全与时光机 (Amber) | 零 `unsafe` 原生 OS 沙箱 | `f8d8baf` | `orangeagent-sandbox/src/linux.rs`, `macos.rs`, `exec.rs` | 单线程跳板进程：`Landlock` 路径裁剪 → `Seccomp` 禁网 → `setrlimit` | `codex-rs/linux-sandbox` 与 macOS Seatbelt |
| `s10` | L4 安全与时光机 (Amber) | 三态异步审批流与高危凭据守卫 | `097e68c` | `orangeagent-sandbox/src/approval.rs`, `guard.rs` | `CommandGuard` 风险分级 → `ApprovalBroker` 挂起等待 → AllowOnce/Always/Deny | `codex-rs/core` 审批策略与 `exec_policy` |
| `s11` | L4 安全与时光机 (Amber) | 内联流式 TUI 与 Shadow-Git 同步时光机 | `a6be91e` | `orangeagent-harness/src/shadow_git.rs`, `orangeagent-cli/src/tui/app.rs`, `tui/time_machine.rs` | `ratatui` Inline Viewport 不劫持滚轮 + `/tree` 对话与工作区同步回滚 | `codex-rs/tui` 内联终端渲染与 Git 状态追踪 |
| `s12` | L5 交互与多端 (Rose) | 双模 Subagent、Worktree 隔离与 AskUser | `233b656` | `orangeagent-harness/src/worktree.rs`, `tools/subagent.rs`, `tools/ask_user.rs` | 并发只读探索 vs `git worktree` 写隔离 + 交互挂起问询 | `codex-rs/core` 子任务委派与用户交互协议 |
| `s13` | L5 交互与多端 (Rose) | 渐进扩展：Skills、Hooks、BM25 MCP 与 LSP | `6b59a42` | `orangeagent-harness/src/skills.rs`, `hooks.rs`, `mcp/bm25.rs`, `lsp.rs` | `AGENTS.md`/`SKILL.md` 按需披露 + `>8` 工具 BM25 懒搜索防破缓存 + 写后 LSP | `codex-rs` MCP 管理器、Skills 与多协议适配 |
| `s14` | L5 交互与多端 (Rose) | Daemon 守护进程、ACP IDE 协议与 Doctor/Cron | `8e6b456` | `orangeagent-cli/src/daemon.rs`, `cron.rs`, `doctor.rs`, `orangeagent-spine/src/acp.rs` | UDS(`0600`)+SSE 多端 `attach` 实时同屏 + Zed/Neovim ACP JSON-RPC | `codex-rs/app-server` 守护化与多端协议层 |

---

### 5.3 构建期 Git 快照管线（Data Pipeline）

为了兼顾「真实源码逐行演进可对比」与「独立仓库免跨仓 CI 部署」：

1. 在 `learn-orangeagent/scripts/extract-git-data.mjs` 中维护上述 14 课的 `{ id, commit, featuredFiles }` 清单，以及全部 14 课精选文件的**全局并集 `trackedFiles`（约 35 个核心 `.rs` 文件）**。
2. 运行 `npm run sync-data`（默认读取 `ORANGEAGENT_REPO_PATH || '../orangeagent'`）：
   - 对每个里程碑 Commit，通过 `git ls-tree -r` 统计累计 Rust LOC、Crate 列表与工具数，写入轻量索引文件 `src/data/generated/manifest.json`（打包进页面元数据）；
   - 对每个里程碑 Commit，提取 `trackedFiles` 中**在该 Commit 时已存在的全部文件快照**，按课拆分为独立静态文件 `public/data/snapshots/s01.json` … `public/data/snapshots/s14.json`（单文件约 150–300 KB，gzip 后约 35–60 KB，提交入库）。
3. **Compare 页真实演进 Diff**：
   - `/zh/compare/` 按需 `fetch` 选中的两个快照 `sA.json` 与 `sB.json`（首屏 0 KB 额外负担）；
   - 对两个快照中的共享文件与新增文件实时计算 `Unified` / `Split` 行级 Diff（如对比 `s02` 与 `s14` 时，既展示新增模块，也能看到 `loop_runner.rs`、`runner.rs` 等早期文件的真实逐行演进），并用 Shiki 或轻量高亮渲染。
4. **单课正文与 Codex 对照内容**：
   - 存放于 `src/content/zh/lessons/s01.ts` … `s14.ts`（强类型 TypeScript 数据对象，包含 `problem`、`solution`、`walkthrough`、`changesFromPrev`、`tryIt`、`evalEvolutionRefs`、`codexComparison`、`deepDive`）；
   - `codexComparison` 强类型包含 `{ pinnedCommit, modulePaths, keySymbols, githubLinks, architectureContrast, tradeOffs }`，全部在实现期对照锁定的 `openai/codex` 真实源码填写；
   - 后续扩展 `src/content/en/` 时可直接复用同一套 Schema。

---

## 6. 留给实现者决定的细节（Left to the Builder）

以下工程细节无需再向用户确认，由实现者在规划与编码阶段自行决策：
- Next.js 具体次版本、Tailwind v4 vs v3 配置与字体加载方案（如 `Inter` / `JetBrains Mono` / 系统中文无衬线回退）。
- 14 个交互步进器的公共引擎抽象（如统一的 `StepperShell` + 声明式步骤数据驱动 SVG 节点/边高亮与状态卡片渲染，减少重复代码）。
- Eval Lab 图表的具体实现方式（轻量原生 SVG 图表或 `recharts`）。
- Shiki 亮/暗双主题具体配色名（如 `github-light` / `github-dark-dimmed`）与移动端响应式折叠细节。
- 单元测试/构建校验策略（确保 `npm run build` 静态导出 0 错误、所有 14 课路由和 Compare 参数正常渲染）。
