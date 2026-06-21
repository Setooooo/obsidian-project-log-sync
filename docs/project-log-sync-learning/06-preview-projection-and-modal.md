# 06. Preview Projection 与 Modal

这一章回答一个问题：preview report 如何变成用户能确认的弹窗？

## Preview 的数据流

preview 可以来自两个入口：

- 命令同步：`syncCurrentDailyNote({ dryRun: true })`
- assignment panel：`previewAssignmentCommit()`

它们都会得到 `ProjectLogSyncPreview`：

```ts
{
  dailyNoteChange?: { path, action: "update" },
  report: ProjectLogSyncReport
}
```

然后统一进入 [../../plugins/project-log-sync/src/preview.ts](../../plugins/project-log-sync/src/preview.ts)：

```mermaid
flowchart LR
  Preview["ProjectLogSyncPreview"] --> Projection["getProjectLogSyncPreviewProjection()"]
  Projection --> Summary["summary counts"]
  Projection --> Sections["render sections"]
  Projection --> Confirm["canConfirm + disabledReason"]
  Projection --> Modal["preview-modal.ts"]
```

## Projection 负责什么

`getProjectLogSyncPreviewProjection()` 把底层 report 转成 UI 友好的形状：

- `summary`：Daily Note update、create、update、unchanged、skipped、warnings、errors 的数量。
- `sections`：每一组要显示的路径或消息。
- `canConfirm`：是否允许点 Apply。
- `disabledReason`：不能确认时展示的原因。

确认规则当前是：

```text
没有 errors，并且至少有一个可写变化
```

可写变化包括 Daily Note update、project log create、project log update。

## Modal 负责什么

[../../plugins/project-log-sync/src/preview-modal.ts](../../plugins/project-log-sync/src/preview-modal.ts) 的 `confirmProjectLogSyncPreview()` 负责：

- 打开 Obsidian `Modal`。
- 调用 projection。
- 渲染 summary、sections、disabled reason。
- 返回用户是否确认。

modal 不应该直接数 `report.created.length` 后再决定按钮状态。这样命令同步和 assignment panel 就能共享同一套确认规则。

## Daily Note change 为什么在 preview 里

命令同步不会修改 Daily Note，只会创建或更新 project logs。

assignment commit preview 可能会修改 Daily Note，例如：

- 用户在面板里增加项目。
- legacy heading 会迁移成 `### HH:mm` 加隐藏 marker。

所以 `ProjectLogSyncPreview.dailyNoteChange` 是可选的。preview projection 会把它算入 summary 和 sections，让用户知道 Apply 不只影响项目日志，也可能更新 Daily Note。

## 错误与不可确认

如果 report 有 errors，projection 返回：

```text
canConfirm: false
disabledReason: "Resolve errors before applying."
```

如果没有任何可写变化，返回：

```text
canConfirm: false
disabledReason: "There are no file changes to apply."
```

这个规则集中在 `preview.ts`，测试也集中在 [../../tests/plugin-project-log-sync/preview.test.ts](../../tests/plugin-project-log-sync/preview.test.ts)。

## 常见误解

- preview projection 不是 modal helper。它是 command sync 和 assignment commit 共享的业务投影。
- `unchanged` 会展示给用户，但不算可写变化。
- warning 不会阻止确认；error 会阻止确认。

## 这一章要记住的东西

- report 是底层同步结果，projection 是确认 UI 的稳定输入。
- modal 只负责渲染和返回 confirmed。
- Daily Note update 是 assignment preview 的一部分。

## 小练习

读码：打开 [../../tests/plugin-project-log-sync/preview.test.ts](../../tests/plugin-project-log-sync/preview.test.ts)，找出 errors 阻止确认、unchanged 不允许确认的测试。

小改：如果想让 warnings 也阻止确认，你只应该先改哪里？写出需要新增的测试名称。
