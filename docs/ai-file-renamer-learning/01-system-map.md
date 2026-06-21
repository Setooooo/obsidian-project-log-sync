# 01. 系统地图：这个插件放在整个仓库的哪里

这一章回答：`AI File Renamer` 是一个什么类型的 Obsidian 插件，它和仓库、构建脚本、测试系统分别是什么关系？

## 一句话理解

`AI File Renamer` 是一个独立的命令型 Obsidian 插件。它不维护复杂面板，也不解析业务 Markdown；它只做一条用户路径：对当前 Markdown 文件生成一个 AI 文件名建议，并在用户确认后重命名原始文件。

```text
Obsidian command palette
  -> plugins/ai-file-renamer/src/main.ts
  -> rename-flow.ts
  -> ai-client.ts / rename-modal.ts / filename.ts
  -> app.fileManager.renameFile(...)
```

## 仓库里的位置

源码在 [../../plugins/ai-file-renamer](../../plugins/ai-file-renamer)。它和现有的 `project-log-sync` 是并列插件，而不是后者的功能模块。

构建入口在 [../../esbuild.config.mjs](../../esbuild.config.mjs)。这个文件维护一个 `plugins` 列表，把两个插件都构建到 `.obsidian/plugins/<plugin-id>`。

测试在 [../../tests/plugin-ai-file-renamer](../../tests/plugin-ai-file-renamer)。这些测试不打开 Obsidian，而是通过纯函数和可注入 runtime 验证插件行为。

## 插件边界

这个插件有三层：

1. Obsidian 边界层：`main.ts`、`settings.ts`、`rename-modal.ts`，直接 import `obsidian`。
2. 业务编排层：`rename-flow.ts`，通过接口接收读文件、AI 请求、确认弹窗、重命名等能力。
3. 纯逻辑层：`filename.ts`、`content.ts`、`settings-data.ts`、`rename-modal-state.ts`，可以直接在 Node 测试里运行。

这个分层是学习重点。它让你能在不启动 Obsidian 的情况下测试大部分逻辑。

## 为什么不全部写在 main.ts

如果全部写在 [../../plugins/ai-file-renamer/src/main.ts](../../plugins/ai-file-renamer/src/main.ts)，代码会很短，但测试会很难写。因为 Obsidian 的 `workspace`、`vault`、`Modal`、`fileManager` 都是运行时对象。

现在的设计把 Obsidian 对象包在 `main.ts` 里，然后传给 [../../plugins/ai-file-renamer/src/rename-flow.ts](../../plugins/ai-file-renamer/src/rename-flow.ts)。测试只需要传入假的 `getActiveFile`、`readFile`、`suggestFilename`、`renameFile`。

## 这一章要记住的东西

- 独立插件目录是 `plugins/ai-file-renamer/`。
- 真正的用户路径从 `main.ts` 的命令回调开始。
- `rename-flow.ts` 是核心编排，不依赖 Obsidian 运行时。
- 纯逻辑模块更容易测试，也更适合学习和复刻。

## 小练习

1. 打开 [../../plugins/ai-file-renamer/src/main.ts](../../plugins/ai-file-renamer/src/main.ts)，找出它传给 `runAiFileRenameCommand` 的每一个函数。
2. 打开 [../../tests/plugin-ai-file-renamer/rename-flow.test.ts](../../tests/plugin-ai-file-renamer/rename-flow.test.ts)，找出测试里对应的假函数。
3. 用自己的话说明：为什么 `rename-flow.ts` 不直接 import `Notice` 或 `requestUrl`？

