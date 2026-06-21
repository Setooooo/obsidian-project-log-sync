# Project Log Sync 源码学习路线

这组文档帮助你重新学习当前 Obsidian 插件版 `Project Log Sync`。目标不是背文件名，而是建立一条能改代码的路线：从插件入口出发，沿着命令同步和 assignment panel 两条用户路径，理解 Daily Note 如何变成项目日志嵌入链接。

默认你已经能读 TypeScript，但不一定熟悉 Obsidian 插件 API，也不一定知道本项目为什么拆出 `Daily Note Grammar`、`Assignment Commit`、`Project Log Sync Preview Projection` 这些 deep module。

## 你将学到什么

- Obsidian 插件入口如何把命令、面板、设置接到业务模块。
- Daily Note Markdown 如何被解析成 grammar，再投影成 sync 和 assignment 使用的 entry。
- 命令同步为什么先 dry run preview，再确认 apply。
- assignment panel 如何加载 state、渲染编辑界面、提交写回并触发同步。
- sync core 如何通过 `ProjectLogTargetStore` seam 隔离 Obsidian Vault。
- preview projection 如何把 report 变成确认弹窗能显示和判断的形状。
- 测试 harness 如何让这些路径不打开 Obsidian 也能验证。

## 推荐阅读顺序

1. [01-system-map.md](01-system-map.md)：先建立插件系统地图和模块边界。
2. [02-daily-note-grammar.md](02-daily-note-grammar.md)：理解 Daily Note 的唯一 grammar module。
3. [03-command-preview-sync-flow.md](03-command-preview-sync-flow.md)：跟一次命令同步读 dry run、确认、apply。
4. [04-assignment-panel-flow.md](04-assignment-panel-flow.md)：跟 assignment panel 读 state、renderer、commit。
5. [05-sync-core-and-writer.md](05-sync-core-and-writer.md)：理解 sync core、Vault seam 和 writer。
6. [06-preview-projection-and-modal.md](06-preview-projection-and-modal.md)：理解 preview projection 和 modal 边界。
7. [07-tests-and-debugging.md](07-tests-and-debugging.md)：学习测试入口、调试路线和常用检查。

## 当前源码地图

- 插件入口：[../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)
- 命令同步 adapter：[../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts)
- 同步核心：[../../plugins/project-log-sync/src/sync-core.ts](../../plugins/project-log-sync/src/sync-core.ts)
- Daily Note grammar：[../../plugins/project-log-sync/src/daily-note-grammar.ts](../../plugins/project-log-sync/src/daily-note-grammar.ts)
- 项目日志 writer：[../../plugins/project-log-sync/src/writer.ts](../../plugins/project-log-sync/src/writer.ts)
- assignment 加载：[../../plugins/project-log-sync/src/assignment-service.ts](../../plugins/project-log-sync/src/assignment-service.ts)
- assignment 提交：[../../plugins/project-log-sync/src/assignment-commit.ts](../../plugins/project-log-sync/src/assignment-commit.ts)
- assignment view：[../../plugins/project-log-sync/src/assignment-view.ts](../../plugins/project-log-sync/src/assignment-view.ts)
- preview projection：[../../plugins/project-log-sync/src/preview.ts](../../plugins/project-log-sync/src/preview.ts)
- preview modal：[../../plugins/project-log-sync/src/preview-modal.ts](../../plugins/project-log-sync/src/preview-modal.ts)
- 领域词表：[../../CONTEXT.md](../../CONTEXT.md)
- 插件测试：[../../tests/plugin-project-log-sync](../../tests/plugin-project-log-sync)

## 建议学习方式

每章按这个节奏读：

1. 先看本章的 Mermaid 路径图或文字链路。
2. 打开文档链接到的源码，按调用顺序跳转。
3. 回答“这一章要记住的东西”里的核心问题。
4. 做“小练习”：先读码，再尝试一个很小的改动设计，不一定真的提交。

如果你读到某个模块觉得散，先回到 [../../CONTEXT.md](../../CONTEXT.md) 看领域词。当前文档会把这些词当作稳定语言使用。

## 常用验证命令

```powershell
npm run test:plugin
npm run test:cli
npm run typecheck
npm run build:plugin
```

文档本身重整时通常只需要检查 Markdown 链接和 `git diff --check`；改源码时再运行上面的完整命令。
