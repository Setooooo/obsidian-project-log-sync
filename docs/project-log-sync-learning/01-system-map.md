# 01. 插件系统地图

这一章回答一个问题：`Project Log Sync` 在 Obsidian 插件系统里有哪些入口，它们分别把工作交给谁？

## 一句话模型

这个插件有两个主要用户入口：命令同步和 assignment panel。它们共享 Daily Note grammar、preview projection、sync core 和 writer。

```mermaid
flowchart TD
  Obsidian["Obsidian loads plugin"] --> Main["main.ts"]
  Main --> Command["Sync current daily note command"]
  Main --> Panel["Assignment panel view"]
  Main --> Settings["Settings tab"]
  Command --> Sync["sync.ts"]
  Command --> PreviewModal["preview-modal.ts"]
  Panel --> AssignmentService["assignment-service.ts"]
  Panel --> AssignmentCommit["assignment-commit.ts"]
  AssignmentService --> Grammar["daily-note-grammar.ts"]
  AssignmentCommit --> Grammar
  AssignmentCommit --> Sync
  Sync --> SyncCore["sync-core.ts"]
  SyncCore --> Grammar
  SyncCore --> Writer["writer.ts"]
```

## 入口文件怎么读

插件入口在 [../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)。

`ProjectLogSyncPlugin.onload()` 做三类注册：

- `registerProjectLogAssignmentPanel()`：注册 assignment panel 的 view type 和打开命令。
- `addCommand({ id: "sync-current-daily-note" })`：注册当前 Daily Note 同步命令。
- `addSettingTab()`：注册设置页。

`main.ts` 是 Obsidian 世界的边界。它知道 `Plugin`、`Notice`、`WorkspaceLeaf`，但不直接解析 Daily Note，也不直接生成项目日志 Markdown。

## 两条运行路径

命令同步路径：

```text
main.ts command
-> syncCurrentDailyNote({ dryRun: true })
-> confirmProjectLogSyncPreview()
-> syncCurrentDailyNote({ dryRun: false })
-> Notice
```

assignment panel 路径：

```text
assignment-registration.ts
-> ProjectLogAssignmentView
-> loadAssignmentState()
-> renderAssignmentView()
-> previewAssignmentCommit()
-> confirmProjectLogSyncPreview()
-> applyAssignmentCommit()
```

这两条路径最终都会走到 `syncDailyNoteContent()` 和 `syncDailyNoteProjectLogs()`。差别是：命令同步直接读当前 Daily Note；assignment panel 会先把用户在面板里编辑的项目归属写回 Daily Note，再同步项目日志。

## 设置如何进入系统

默认设置在 [../../plugins/project-log-sync/src/settings.ts](../../plugins/project-log-sync/src/settings.ts)：

```ts
{
  dailyFolder: "Daliy",
  projectRootFolder: "Project",
  projectLogFolder: "01-日志"
}
```

这些值影响两类路径：

- Daily Note 路径：`Daliy/YYYY-MM-DD.md`
- Project Log 路径：`Project/<项目名>/01-日志/YYYY-MM-DD.md`

设置页只负责保存字符串；路径判断和拼接分别在 [../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts)、[../../plugins/project-log-sync/src/assignment-service.ts](../../plugins/project-log-sync/src/assignment-service.ts)、[../../plugins/project-log-sync/src/sync-core.ts](../../plugins/project-log-sync/src/sync-core.ts) 中使用。

## 为什么现在是 deep modules

旧的学习路线更像“从 sync 读到底”。现在项目变大后，真正稳定的是几个领域模块：

- `Daily Note Grammar`：统一 Daily Note 标题、marker、legacy、assignment 投影规则。
- `Assignment Commit`：统一 assignment 提交事务，负责冲突检查、Daily Note 写回、preview 和 sync 顺序。
- `Project Log Sync Preview Projection`：统一 preview 的 summary、sections、confirmability。
- `sync-core`：统一项目日志同步逻辑，通过 `ProjectLogTargetStore` seam 接入不同存储实现。

这些 module 深，是因为调用方给它们少量输入，就能获得完整行为；调用方不需要自己扫描 Markdown 行、拼 report、猜确认按钮是否可用。

## 常见误解

- 不要把 `main.ts` 当业务核心。它是 Obsidian lifecycle adapter。
- 不要从 UI 组件里追 Markdown 解析规则。解析规则在 `daily-note-grammar.ts`。
- 不要把 preview modal 当 report 计算器。report 到 UI 的投影在 `preview.ts`。

## 这一章要记住的东西

- 入口有两个：命令同步和 assignment panel。
- 两个入口共享 grammar、preview、sync core，而不是各自实现一份规则。
- 学源码时先问“这段代码属于 adapter、state、commit、grammar、sync core、writer 里的哪一层”。

## 小练习

读码：打开 [../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)，指出命令同步里 dry run 和 apply 两次调用的区别。

小改：如果要新增一个 ribbon icon 来触发同样的命令，你会把新入口接到哪里？先写出调用链，不需要真的改代码。
