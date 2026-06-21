# AI File Renamer 源码学习路线

这组文档帮助你学习新写的 Obsidian 插件 `AI File Renamer`。目标不是背 API，而是建立一条能读、能改、能复刻、能测试调试的路线：从 Obsidian 命令入口出发，沿着“读取当前文件 -> 调用 Responses API -> 弹窗确认 -> 重命名原文件”的路径，把每个文件的责任边界看清楚。

默认你已经能读 TypeScript，但不要求你熟悉 Obsidian 插件开发、Responses API 或测试驱动设计。

## 你将学到什么

- 每个源码文件为什么存在，以及它们如何协作。
- Obsidian 插件入口如何注册命令、读取设置、接入 `workspace`、`vault`、`fileManager`。
- 为什么核心流程拆成可注入的 `runAiFileRenameCommand`，而不是全部写在 `main.ts`。
- Responses API 请求体、结构化输出解析、错误处理和 mock 测试方式。
- Modal 为什么还要有一个 `rename-modal-state.ts` 纯逻辑投影。
- 如何通过测试理解边界：文件名规则、设置归一化、异步目标锁定、冲突处理、构建产物。
- 如何基于这个插件复刻一个新的 Obsidian 命令型插件。

## 推荐阅读顺序

1. [01-system-map.md](01-system-map.md)：先看插件在 Obsidian 和仓库里的位置。
2. [02-concept-model.md](02-concept-model.md)：理解核心概念和数据形状。
3. [03-command-runtime-path.md](03-command-runtime-path.md)：沿命令运行路径读源码。
4. [04-api-modal-settings.md](04-api-modal-settings.md)：拆开 Responses API、Modal 和设置页。
5. [05-tests-and-debugging.md](05-tests-and-debugging.md)：用测试倒推设计和调试路线。
6. [06-replicate-and-modify.md](06-replicate-and-modify.md)：用这个插件复刻新插件，或做小改动。

## 当前源码地图

- 插件入口：[../../plugins/ai-file-renamer/src/main.ts](../../plugins/ai-file-renamer/src/main.ts)
- 命令编排：[../../plugins/ai-file-renamer/src/rename-flow.ts](../../plugins/ai-file-renamer/src/rename-flow.ts)
- AI 请求与响应解析：[../../plugins/ai-file-renamer/src/ai-client.ts](../../plugins/ai-file-renamer/src/ai-client.ts)
- 文件名规则：[../../plugins/ai-file-renamer/src/filename.ts](../../plugins/ai-file-renamer/src/filename.ts)
- 内容截断：[../../plugins/ai-file-renamer/src/content.ts](../../plugins/ai-file-renamer/src/content.ts)
- 确认弹窗：[../../plugins/ai-file-renamer/src/rename-modal.ts](../../plugins/ai-file-renamer/src/rename-modal.ts)
- 弹窗状态投影：[../../plugins/ai-file-renamer/src/rename-modal-state.ts](../../plugins/ai-file-renamer/src/rename-modal-state.ts)
- 设置数据：[../../plugins/ai-file-renamer/src/settings-data.ts](../../plugins/ai-file-renamer/src/settings-data.ts)
- 设置页 UI：[../../plugins/ai-file-renamer/src/settings.ts](../../plugins/ai-file-renamer/src/settings.ts)
- 插件清单：[../../plugins/ai-file-renamer/manifest.json](../../plugins/ai-file-renamer/manifest.json)
- 测试目录：[../../tests/plugin-ai-file-renamer](../../tests/plugin-ai-file-renamer)
- 多插件构建：[../../esbuild.config.mjs](../../esbuild.config.mjs)

## 建议学习方式

每章按这个节奏读：

1. 先看本章开头的“这一章回答什么问题”。
2. 打开文档里的源码链接，按调用顺序跳转。
3. 回答“这一章要记住的东西”里的问题。
4. 做“小练习”：先读码，再设计一个小改动；不一定立刻提交。

## 常用验证命令

```powershell
npx tsx --test tests/plugin-ai-file-renamer/*.test.ts
npm run test:plugin
npm run typecheck
npm run build:plugin
npm run check
```

只改学习文档时，通常检查 Markdown 链接和 `git diff --check` 就够；改源码时再运行上面的完整命令。

