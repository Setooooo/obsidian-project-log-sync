# 02. 从命令面板读一次运行路径

这一章回答一个问题：当你在 Obsidian 命令面板运行 `Project Log Sync: Sync current daily note` 时，代码实际按什么顺序执行？

## 运行链路

```mermaid
sequenceDiagram
  participant User as 用户
  participant Main as main.ts
  participant Sync as sync.ts
  participant Grammar as daily-note-grammar.ts
  participant Writer as writer.ts
  participant Vault as Obsidian Vault
  User->>Main: 运行命令
  Main->>Sync: syncCurrentDailyNote({ app, activeFile, settings })
  Sync->>Vault: read(activeFile)
  Sync->>Grammar: parseDailyNoteGrammar(...)
  Sync->>Grammar: getProjectLogEntries(...)
  Sync->>Writer: buildProjectLogContent(...)
  Sync->>Vault: create/process(...)
  Sync-->>Main: report
  Main->>User: Notice
```

## 第一步：命令回调

入口在 [../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)。

命令回调里做的事很少：

```ts
const report = await syncCurrentDailyNote({
  app: this.app as unknown as SyncCurrentDailyNoteOptions["app"],
  activeFile: this.app.workspace.getActiveFile(),
  settings: this.settings,
});
new Notice(formatSyncNotice(report));
```

这里有三个关键输入：

- `app`：Obsidian 应用对象，后续通过 `app.vault` 读写文件。
- `activeFile`：当前打开的文件。
- `settings`：Daily 文件夹、项目根目录、项目日志子目录。

## 第二步：同步函数先做边界校验

主流程在 [../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts) 的 `syncCurrentDailyNote()`。

它先创建一个空 report，然后检查两件事：

- 没有当前文件：返回 `No active file`。
- 当前文件不是 `Daliy/YYYY-MM-DD.md`：返回 `Current file is not a daily note`。

这个校验很重要。当前版本只同步当前打开的 Daily Note，不做全库扫描。

## 第三步：Daily 文本变成 entries

通过校验后，`sync.ts` 调用：

```ts
const content = await app.vault.read(activeFile);
const grammar = parseDailyNoteGrammar({ content });
entries = getProjectLogEntries(grammar, { date, relativePath: activeFile.path, warnings });
```

这一步把 Markdown 字符串变成结构化 entry：

```ts
{
  time: "19:46",
  projects: ["JavaScript"],
  embedTarget: "Daliy/2026-06-03#19:46",
  alias: "2026-06-03 19:46"
}
```

后面的同步逻辑不再关心原始 Markdown 行，只处理这些结构化数据。

## 第四步：按项目分组并写文件

`sync.ts` 会把 entries 按项目名分组。比如一条 Daily 记录标记了两个项目：

```markdown
%% project:: JavaScript, Obsidian %%
```

它会同时进入两个目标文件：

```text
Project/JavaScript/01-日志/YYYY-MM-DD.md
Project/Obsidian/01-日志/YYYY-MM-DD.md
```

如果目标文件存在，使用 `vault.process()` 更新；如果不存在，先创建缺失文件夹，再使用 `vault.create()` 创建文件。

## 第五步：report 变成 Notice

`syncCurrentDailyNote()` 不直接显示 UI，而是返回 report：

```ts
{
  created: [],
  updated: [],
  unchanged: [],
  skipped: [],
  warnings: [],
  errors: []
}
```

[../../plugins/project-log-sync/src/notice.ts](../../plugins/project-log-sync/src/notice.ts) 的 `formatSyncNotice()` 再把它变成 Obsidian Notice。这样 Notice 文案也能脱离 Obsidian 单独测试。

## 这一章要记住的东西

- 命令入口只负责收集输入和显示结果。
- `syncCurrentDailyNote()` 是同步的唯一主路径。
- report 是模块之间传递结果的稳定形状。

## 小练习

打开 [../../tests/plugin-project-log-sync/sync.test.ts](../../tests/plugin-project-log-sync/sync.test.ts)，找到“当前文件不是 daily note”的测试。对照 `sync.ts`，确认这个错误是在读取文件之前还是之后发生的。
