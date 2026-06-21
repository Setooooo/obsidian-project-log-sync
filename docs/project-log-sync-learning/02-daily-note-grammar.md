# 02. Daily Note Grammar

这一章回答一个问题：Daily Note Markdown 是怎样变成 sync 和 assignment 都能使用的结构化数据的？

## Grammar 负责什么

[../../plugins/project-log-sync/src/daily-note-grammar.ts](../../plugins/project-log-sync/src/daily-note-grammar.ts) 是 Daily Note 规则的唯一 module。它拥有这些规则：

- 扫描 `### HH:mm` 时间标题。
- 识别隐藏 marker：`%% project:: A, B %%`。
- 识别 legacy 可见标题：`### HH:mm [project:: A, B]`。
- 检测重复时间标题。
- 规范化项目名并拒绝保留字符。
- 为 assignment 保留 line metadata，用来写回原 Daily Note。

调用方不应该自己按行扫描 Daily Note。它们先拿到 `DailyNoteGrammar`，再选择需要的投影。

```mermaid
flowchart LR
  Markdown["Daily Note Markdown"] --> Parse["parseDailyNoteGrammar()"]
  Parse --> Grammar["DailyNoteGrammar"]
  Grammar --> SyncProjection["getProjectLogEntries()"]
  Grammar --> AssignmentProjection["getAssignmentEntries()"]
  AssignmentProjection --> Apply["applyDailyNoteAssignments()"]
```

## 外部格式与内部模型

Daily Note 推荐格式：

```markdown
### 19:46
%% project:: JavaScript, Obsidian %%
学习数组和对象。
```

sync 投影会把它变成 `ProjectLogEntry`：

```ts
{
  date: "2026-06-03",
  relativePath: "Daliy/2026-06-03.md",
  time: "19:46",
  projects: ["JavaScript", "Obsidian"],
  embedTarget: "Daliy/2026-06-03#19:46",
  alias: "2026-06-03 19:46"
}
```

assignment 投影会把同一块变成 `DailyAssignmentEntry`，额外带上 `bodyPreview`、`isLegacy`、`headingLineIndex`、`markerLineIndex`。这些字段不是给用户看的，而是为了让面板编辑后能只替换 heading/marker，不重写正文。

## Legacy 规则

旧格式长这样：

```markdown
### 19:46 [project:: JavaScript]
学习数组和对象。
```

它在两个投影里的行为不同：

- `getProjectLogEntries()`：产生 warning，并跳过这个 block，避免生成不稳定嵌入。
- `getAssignmentEntries()`：保留 entry，标记 `isLegacy: true`，让面板可以迁移它。

迁移发生在 `applyDailyNoteAssignments()`。apply 后会变成：

```markdown
### 19:46
%% project:: JavaScript %%
学习数组和对象。
```

这就是为什么 legacy 规则必须在 grammar module 内部集中：sync 和 assignment 对同一格式的处理不同，但它们都依赖同一份识别结果。

## 项目名规则

`normalizeProjectName()` 会 trim 项目名，并拒绝包含这些字符的项目：

```text
| # [ ]
```

原因是项目名会进入路径和 Obsidian 链接。非法项目名如果晚到 writer 或 Vault 层才发现，错误位置会很难追。

`parseProjectList()` 负责把逗号分隔的项目列表变成去重后的数组。空项目会被忽略。

## bodyPreview 的边界

`getAssignmentEntries()` 的 `bodyPreview` 只用于面板展示。它会：

- 跳过 marker 行。
- 跳过空行。
- 默认只取前三条非空正文。

它不会参与 sync 输出，也不会写回 Daily Note。

## 常见误解

- `DailyNoteGrammar` 不是普通数据传输对象。它用内部 symbol 保存 parsed blocks 和 line metadata，调用方只能通过导出的函数投影。
- `applyDailyNoteAssignments()` 不是 Markdown formatter。它只替换 assignment entry 对应的 heading 和 marker，保留正文和空行。
- 重复 `### HH:mm` 是 grammar 错误，不是 sync core 错误。

## 这一章要记住的东西

- Daily Note 行扫描只能在 `daily-note-grammar.ts`。
- sync 需要 `ProjectLogEntry[]`，assignment 需要 `DailyAssignmentEntry[]`。
- legacy 规则集中在 grammar，投影时分流。

## 小练习

读码：打开 [../../tests/plugin-project-log-sync/daily-note-grammar.test.ts](../../tests/plugin-project-log-sync/daily-note-grammar.test.ts)，找出 legacy 在 sync 投影和 assignment 投影里的两个测试。

小改：假设要允许 `#### HH:mm` 作为时间标题，先写下你会改哪些 grammar 测试，再判断这会不会影响 Obsidian embed target。
