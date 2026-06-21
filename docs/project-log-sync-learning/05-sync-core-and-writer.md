# 05. Sync Core 与 Writer

这一章回答一个问题：项目日志文件是怎样被计算、创建和更新的？

## 同步核心路径

[../../plugins/project-log-sync/src/sync-core.ts](../../plugins/project-log-sync/src/sync-core.ts) 是项目日志同步核心。它不导入 `obsidian`，而是依赖 `ProjectLogTargetStore` interface。

```mermaid
flowchart TD
  Content["Daily Note content"] --> Grammar["parseDailyNoteGrammar()"]
  Grammar --> Entries["getProjectLogEntries()"]
  Entries --> Group["group by project"]
  Group --> Target["Project/<project>/01-日志/<date>.md"]
  Target --> StoreRead["targetStore.read(path)"]
  StoreRead --> Writer["buildProjectLogContent()"]
  Writer --> Compare["same or changed?"]
  Compare --> Report["ProjectLogSyncReport"]
  Compare --> StoreWrite["targetStore.write()"]
```

`syncDailyNoteProjectLogs()` 的输入已经是明确的 Daily Note 内容、日期、路径、设置和 target store。它不关心 active file，也不关心 Obsidian UI。

## ProjectLogTargetStore seam

`ProjectLogTargetStore` 是 sync core 与存储之间的 seam：

```ts
interface ProjectLogTargetStore {
  read(path): Promise<ProjectLogTargetSnapshot>;
  write(snapshot, buildContent): Promise<void>;
}
```

Obsidian adapter 在 [../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts) 里创建。测试可以提供自己的 fake store，所以 sync core 可以在 Node 环境里验证：

- 目标文件不存在时 report `created`。
- 目标文件存在且内容变化时 report `updated`。
- 目标文件内容相同时 report `unchanged`。
- `dryRun` 时不调用 write。

这就是 seam 的价值：核心逻辑深，外部 adapter 薄。

## entries 如何变成目标路径

`getProjectLogEntries()` 产生的每个 entry 包含项目数组。sync core 会按项目分组。同一条 Daily Note 记录可以同步到多个项目日志。

目标路径由设置决定：

```text
Project/<project>/01-日志/<date>.md
```

路径拼接使用 [../../plugins/project-log-sync/src/vault-path.ts](../../plugins/project-log-sync/src/vault-path.ts) 的 `joinVaultPath()`，避免手写斜杠细节散落各处。

## Writer 的托管区域

[../../plugins/project-log-sync/src/writer.ts](../../plugins/project-log-sync/src/writer.ts) 负责生成项目日志 Markdown。

新建文件时：

```markdown
# 2026-06-03

<!-- project-log-sync:start -->
![[Daliy/2026-06-03#19:46|2026-06-03 19:46]]
<!-- project-log-sync:end -->
```

已有文件时，writer 只替换 marker 中间的托管区域：

```markdown
<!-- project-log-sync:start -->
自动生成的嵌入链接
<!-- project-log-sync:end -->
```

marker 外的手写内容保留。这让自动同步和人工复盘可以共存。

## skipped、warnings、errors

sync core 用 report 表达结果：

- `skipped`：没有可同步的项目日志 entry。
- `warnings`：可以继续同步，但有需要用户知道的问题，例如 legacy marker 被跳过。
- `errors`：当前 Daily Note 无法可靠同步，例如 grammar 抛错。

preview、notice、view 都不应该重新解释这些底层原因，只消费 report。

## 常见误解

- writer 不负责解析 Daily Note。它只接收 `ProjectLogEmbed[]`。
- sync core 不负责 Obsidian 文件夹创建细节。那是 target store adapter 的工作。
- `dryRun` 仍然需要读目标内容和计算 next content，否则 preview 不可信。

## 这一章要记住的东西

- sync core 负责从 Daily Note content 到 ProjectLogSyncReport。
- `ProjectLogTargetStore` 是同步核心与 Obsidian Vault 的 seam。
- writer 只管理 project-log-sync marker 之间的区域。

## 小练习

读码：打开 [../../tests/plugin-project-log-sync/sync-core.test.ts](../../tests/plugin-project-log-sync/sync-core.test.ts)，找出 dry run 不写目标 store 的测试。

小改：如果要让项目日志里的 embed 按项目内自定义顺序排列，你会优先改 writer、sync core，还是 grammar？先写理由。
