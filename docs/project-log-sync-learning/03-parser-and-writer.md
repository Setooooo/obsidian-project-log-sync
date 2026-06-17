# 03. Grammar 与 Writer：两个纯逻辑核心

这一章回答一个问题：为什么 `daily-note-grammar.ts` 和 `writer.ts` 可以不打开 Obsidian 也能测试？

## 纯逻辑边界

[../../plugins/project-log-sync/src/daily-note-grammar.ts](../../plugins/project-log-sync/src/daily-note-grammar.ts) 和 [../../plugins/project-log-sync/src/writer.ts](../../plugins/project-log-sync/src/writer.ts) 都不导入 `obsidian`。

它们只做字符串和对象之间的转换：

```text
Daily Markdown -> daily-note-grammar.ts -> DailyNoteGrammar
DailyNoteGrammar -> getProjectLogEntries() -> ProjectLogEntry[]
ProjectLogEntry[] -> writer.ts -> Project Log Markdown
```

这就是纯逻辑边界。它们不知道 Vault、命令面板、Notice，也不知道真实文件系统。

## Grammar 识别的格式

`parseDailyNoteGrammar()` 识别 Daily Note 里的时间标题和项目 marker；`getProjectLogEntries()` 再把 grammar 投影成项目日志需要的 entry。它识别这种结构：

```markdown
### 19:46
%% project:: JavaScript, Obsidian %%
学习数组和对象。
```

解析结果里的关键字段是：

```ts
{
  date: "2026-06-03",
  relativePath: "Daliy/2026-06-03.md",
  time: "19:46",
  heading: "19:46",
  projects: ["JavaScript", "Obsidian"],
  embedTarget: "Daliy/2026-06-03#19:46",
  alias: "2026-06-03 19:46"
}
```

其中 `embedTarget` 和 `alias` 会直接影响项目日志里的 Obsidian 嵌入链接。

## Grammar 的规则

当前 grammar 有几条明确规则：

- 只识别 `### HH:mm` 这种三级时间标题。
- 隐藏项目标记必须是 `%% project:: A, B %%`。
- 标记可以在标题后面，允许中间有空行。
- 旧格式 `### 19:46 [project:: JavaScript]` 在项目日志投影里会产生 warning 并跳过；在 assignment 投影里会保留并可迁移。
- 同一天重复时间标题会抛出 `Duplicate heading`。
- 项目名包含 `| # [ ]` 会抛出 `Invalid project name`。

这些规则让 Obsidian 标题引用保持稳定，也避免项目名生成危险路径或错误链接。

## Writer 生成什么

`buildProjectLogContent()` 接收日期、嵌入链接数据和可选的已有内容。新建项目日志时，它生成：

```markdown
# 2026-06-03

<!-- project-log-sync:start -->
![[Daliy/2026-06-03#19:46|2026-06-03 19:46]]
<!-- project-log-sync:end -->
```

这里的链接意思是：嵌入 `Daliy/2026-06-03.md` 里 `### 19:46` 这个标题下面的内容，并显示别名 `2026-06-03 19:46`。

## 托管区域

Writer 只管理两个 marker 之间的内容：

```markdown
<!-- project-log-sync:start -->
自动生成的嵌入链接
<!-- project-log-sync:end -->
```

如果已有项目日志里有手写复盘，writer 会保留 marker 外的内容，只替换 marker 内部。这个设计让项目日志既能自动汇总，也能继续手写总结。

## 这一章要记住的东西

- Grammar 是 Markdown 到 DailyNoteGrammar，再投影成结构化 entry。
- Writer 是结构化 embed 到项目日志 Markdown。
- 两者都是纯函数，所以测试成本低、定位问题快。

## 小练习

打开 [../../tests/plugin-project-log-sync/daily-note-grammar.test.ts](../../tests/plugin-project-log-sync/daily-note-grammar.test.ts) 和 [../../tests/plugin-project-log-sync/parser-writer.test.ts](../../tests/plugin-project-log-sync/parser-writer.test.ts)，找两个测试：

- 旧格式 warning 和 assignment 迁移的测试。
- 保留手写内容的测试。

读完后试着回答：一个错误应该放在 grammar 里处理，还是 writer 里处理？
