# 04. Assignment Panel 流程

这一章回答一个问题：assignment panel 如何把 Daily Note 的时间块变成可编辑项目归属，并安全提交？

## 运行链路

```mermaid
flowchart TD
  Register["assignment-registration.ts"] --> View["ProjectLogAssignmentView"]
  View --> Service["loadAssignmentState()"]
  Service --> Grammar["parseDailyNoteGrammar() + getAssignmentEntries()"]
  View --> State["assignmentViewReducer()"]
  View --> Plan["getAssignmentRenderPlan()"]
  View --> Renderer["renderAssignmentView()"]
  Renderer --> View
  View --> CommitPreview["previewAssignmentCommit()"]
  CommitPreview --> Modal["confirmProjectLogSyncPreview()"]
  View --> CommitApply["applyAssignmentCommit()"]
  CommitApply --> DailyWrite["applyDailyNoteAssignmentCommit()"]
  CommitApply --> Sync["syncDailyNoteContent()"]
```

## 注册与打开

[../../plugins/project-log-sync/src/assignment-registration.ts](../../plugins/project-log-sync/src/assignment-registration.ts) 注册 view type 和打开面板的命令。真正的 view class 在 [../../plugins/project-log-sync/src/assignment-view.ts](../../plugins/project-log-sync/src/assignment-view.ts)。

`ProjectLogAssignmentView` 负责 Obsidian view 生命周期、用户事件、Notice 和 modal。它不负责 Daily Note grammar，也不负责提交事务细节。

## 加载 state

[../../plugins/project-log-sync/src/assignment-service.ts](../../plugins/project-log-sync/src/assignment-service.ts) 的责任已经收缩为 state loading：

- `resolveInitialDailyFile()`：决定默认打开哪个 Daily Note。
- `loadAssignmentState()`：读取 Daily Note，生成 assignment entries。
- `scanProjectOptions()`：扫描已有项目文件夹和手动项目选项。

`loadAssignmentState()` 通过 grammar module 生成 entries：

```text
vault.read(file)
-> parseDailyNoteGrammar({ content })
-> getAssignmentEntries(grammar)
-> AssignmentState
```

如果 Daily Note 里有 legacy marker，entry 会带 `isLegacy: true`，state 的 `isDirty` 也会变成 true，提示面板 apply 后会迁移格式。

## View state 与 renderer

[../../plugins/project-log-sync/src/assignment-view-state.ts](../../plugins/project-log-sync/src/assignment-view-state.ts) 是 reducer。它负责：

- 当前选中的 Daily file。
- 当前 assignment state。
- 手动新增项目。
- 是否正在 apply。
- entry 的 dirty 标记。

[../../plugins/project-log-sync/src/assignment-render.ts](../../plugins/project-log-sync/src/assignment-render.ts) 只决定哪些区域显示、Apply 是否可点。

[../../plugins/project-log-sync/src/assignment-view-renderer.ts](../../plugins/project-log-sync/src/assignment-view-renderer.ts) 只负责 DOM 渲染和把用户操作回调给 view。

这三者合起来让 `assignment-view.ts` 不需要把所有 UI 细节写在一个巨大的方法里。

## Assignment Commit

[../../plugins/project-log-sync/src/assignment-commit.ts](../../plugins/project-log-sync/src/assignment-commit.ts) 是提交事务 module。它集中处理：

- 每次 preview/apply 前读取当前 Daily Note。
- 检查是否与 `originalContent` 不一致。
- preview 时用 hypothetical updated content 做 dry run sync。
- apply 时用 `vault.process()` 写回 Daily Note。
- 写回后用同一份 updated content 同步 project logs。

冲突错误文案是：

```text
Daily note changed outside the assignment panel. Reload before applying.
```

这条规则不放在 view，是因为它属于提交事务的一致性约束，不属于 UI 显示。

## 提交流程为什么深

assignment 提交看起来像几步浅编排：

```text
apply assignment -> sync daily note -> show report
```

但真实规则更多：preview 不能写文件、apply 要检查外部修改、Daily Note 写回和 project-log sync 要用同一份 updated content、错误要让 view 继续按原有 UI 策略处理。把这些放进 `Assignment Commit` 后，view 只表达“预览提交”和“确认提交”。

## 常见误解

- `assignment-service.ts` 不是提交服务。它只加载 state 和项目选项。
- `assignment-view-renderer.ts` 不应该知道 sync 顺序。
- `applyDailyNoteAssignments()` 写回 Markdown；`applyAssignmentCommit()` 负责事务顺序。

## 这一章要记住的东西

- assignment panel 是 load state -> render/edit -> preview commit -> apply commit。
- 视图层负责交互，commit module 负责一致性和写入顺序。
- legacy dirty 是从 grammar projection 进入 assignment state 的。

## 小练习

读码：打开 [../../tests/plugin-project-log-sync/assignment-commit.test.ts](../../tests/plugin-project-log-sync/assignment-commit.test.ts)，找出 preview 不写 Daily Note 的测试。

小改：如果要在 Apply 前增加“必须至少有一个项目”的限制，先判断它应该属于 render plan、view state，还是 assignment commit，并写下原因。
