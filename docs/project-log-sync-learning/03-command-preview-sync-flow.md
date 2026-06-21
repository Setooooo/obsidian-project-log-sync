# 03. 命令同步与确认流程

这一章回答一个问题：从命令面板运行 `Sync current daily note` 时，为什么代码要先 preview，再 apply？

## 运行链路

入口在 [../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts) 的 `addCommand()`。

```mermaid
sequenceDiagram
  participant User as User
  participant Main as main.ts
  participant Sync as sync.ts
  participant Core as sync-core.ts
  participant Modal as preview-modal.ts
  participant Vault as Vault
  User->>Main: Run command
  Main->>Sync: syncCurrentDailyNote(dryRun: true)
  Sync->>Vault: read(activeFile)
  Sync->>Core: syncDailyNoteProjectLogs(dryRun: true)
  Core-->>Main: preview report
  Main->>Modal: confirmProjectLogSyncPreview()
  Modal-->>Main: confirmed
  Main->>Sync: syncCurrentDailyNote(dryRun: false)
  Sync->>Core: syncDailyNoteProjectLogs(dryRun: false)
  Core->>Vault: create/process project logs
  Sync-->>Main: report
  Main->>User: Notice
```

## 第一步：dry run

命令回调先调用：

```ts
syncCurrentDailyNote({
  app: this.app,
  activeFile,
  settings: this.settings,
  dryRun: true,
})
```

`dryRun: true` 的意思是：完整计算会创建、更新、跳过、警告哪些项目日志，但不写 Vault。

这个 report 会传给 [../../plugins/project-log-sync/src/preview-modal.ts](../../plugins/project-log-sync/src/preview-modal.ts)，让用户先看将要发生的变化。

## 第二步：确认

`confirmProjectLogSyncPreview()` 不自己理解 report 字段。它调用 [../../plugins/project-log-sync/src/preview.ts](../../plugins/project-log-sync/src/preview.ts) 的 `getProjectLogSyncPreviewProjection()`，得到 modal 需要的形状：

- summary counts
- sections
- `canConfirm`
- `disabledReason`

这让 modal 只负责显示和按钮交互。是否允许确认，不散落在 UI 代码里。

## 第三步：apply

用户确认后，命令回调再次调用 `syncCurrentDailyNote()`，这次不传 `dryRun: true`。

第二次调用会重新读取当前 Daily Note。这个设计很简单：命令同步没有保存旧内容，也没有 assignment panel 那种编辑状态，所以 apply 时以当前文件为准。

如果 report 有 `created` 或 `updated`，sync core 会通过 target store 写入项目日志；如果内容没变，进入 `unchanged`。

## 边界校验在哪里

[../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts) 的 `syncCurrentDailyNote()` 先做入口校验：

- 没有 active file：`No active file`
- 当前文件不是 `Daliy/YYYY-MM-DD.md`：`Current file is not a daily note`

通过后才读取 Vault，并把内容交给 `syncDailyNoteContent()`。

`syncDailyNoteContent()` 用于“我已经有 Daily Note 内容了”的路径。assignment commit 就会调用它，避免写回 Daily Note 后再绕回 active file 重新读。

## Report 是稳定边界

`ProjectLogSyncReport` 定义在 [../../plugins/project-log-sync/src/sync-core.ts](../../plugins/project-log-sync/src/sync-core.ts)。它包含：

- `created`
- `updated`
- `unchanged`
- `skipped`
- `warnings`
- `errors`

命令入口、preview projection、notice 都只消费 report，不关心 sync core 内部如何分组、如何写文件。

## 常见误解

- dry run 不是“少走一点逻辑”。它应该走完整投影和 writer 计算，只是不写 Vault。
- preview modal 不应该计算 report。它只显示 projection。
- 命令同步的 apply 会重新读当前 Daily Note；assignment apply 不走这个策略，因为 assignment 有外部修改冲突检查。

## 这一章要记住的东西

- 命令同步是 dry run -> confirm -> apply。
- `syncCurrentDailyNote()` 是 Obsidian active file adapter。
- `syncDailyNoteContent()` 是已有 Daily content 的同步入口。

## 小练习

读码：打开 [../../tests/plugin-project-log-sync/main.test.ts](../../tests/plugin-project-log-sync/main.test.ts)，找到命令注册和确认流程相关测试，画出测试里的 fake app 如何替代 Obsidian。

小改：如果希望用户取消确认时出现 Notice，先判断应该改 `main.ts`、`preview-modal.ts` 还是 `notice.ts`，并说明理由。
