# Learn OrangeAgent

交互式 Rust Coding Agent 教程站：跟着 [OrangeAgent](https://github.com/Tidehyc/orangeagent) 的里程碑，一课一个机制，从 Agent Loop 一路拆到并发与守护进程，并与 codex-rs 的实现做对照。

**在线阅读：https://tidehyc.github.io/learn-orangeagent/**

## 课程目录

| 课 | 主题 |
|---|---|
| s01 | The Agent Loop |
| s02 | Tool Use |
| s03 | Streaming & Replay |
| s04 | Session Tree |
| s05 | Prompt Cache |
| s06 | Memory Search |
| s07 | Context Compact |
| s08 | OS Sandbox |
| s09 | Approvals |
| s10 | Time Machine |
| s11 | Subagent & Worktree |
| s12 | Skills, Hooks & MCP |
| s13 | Concurrency & Daemon |

除课程外还有：架构分层（layers）、里程碑时间线（timeline）、版本对比（compare）、评测对照（eval）四个页面。

## 与 OrangeAgent 的关系

OrangeAgent 是用 Rust 写的 Coding Agent 本体；本站是它的配套教程——每节课对应 OrangeAgent 的一个里程碑机制，讲清设计取舍，并对照 codex-rs 的做法。想看代码去主仓，想理解为什么这么写看本站。

## 本地运行

```bash
npm install
npm run dev      # 开发
npm run build    # 静态导出到 out/
npm test         # vitest
```

部署到 GitHub Pages 项目页时需带子路径构建：

```bash
NEXT_PUBLIC_BASE_PATH=/learn-orangeagent npm run build
```

## 自动部署

推送到 `master` 分支或手动触发时，[.github/workflows/ci-deploy.yml](.github/workflows/ci-deploy.yml) 会自动执行 `npm test`、带子路径的静态构建与 `npm run typecheck`，并将 `out/` 发布到 `gh-pages` 分支。

## License

[MIT](LICENSE)
