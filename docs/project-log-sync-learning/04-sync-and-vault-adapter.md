# 04. Sync 与 Vault Adapter：把纯逻辑接到 Obsidian

这一章回答一个问题：`sync.ts` 如何把 Obsidian 文件读写和 grammar/writer 串起来？

## sync.ts 的角色

[../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts) 是应用层。它既不是 UI，也不是纯文本工具，而是一次同步的编排者。

它负责：

- 确认当前文件是目标 Daily Note。
- 从 Vault 读取 Daily 内容。
- 调用 Daily Note grammar 得到 entries。
- 按项目分组。
- 计算项目日志目标路径。
- 调用 writer 生成新内容。
- 创建或更新 Vault 文件。
- 返回 report。

## 最小 Obsidian 接口

`sync.ts` 没有直接依赖完整的 Obsidian `App` 类型，而是定义了自己需要的最小接口：

```ts
type SyncVault = {
  read(...): Promise<string>;
  create(...): Promise<VaultFile>;
  process(...): Promise<string>;
  createFolder(...): Promise<void>;
  getAbstractFileByPath(...): VaultEntry | null;
};
```

这个设计很重要：同步逻辑只声明“我需要这些能力”，而不是绑定整个 Obsidian 世界。测试 harness 才能用假的 vault 来满足这个接口。

## 当前文件校验

同步只接受这种当前文件：

```text
Daliy/YYYY-MM-DD.md
```

`sync.ts` 使用当前文件的 `basename` 作为日期，再用设置拼出期望路径：

```text
settings.dailyFolder + "/" + basename + ".md"
```

如果当前文件路径不匹配，直接返回 error，不读取文件、不写项目日志。

## 目标路径生成

每个项目的目标路径是：

```text
Project/<项目名>/01-日志/YYYY-MM-DD.md
```

真实代码里用 `joinVaultPath()` 拼路径。它会把反斜杠和斜杠统一成 Obsidian Vault 风格的 `/`，避免 Windows 路径分隔符混进 vault path。

## 创建、更新和不变

对每个项目，`sync.ts` 分三种情况：

- 目标文件不存在：创建缺失文件夹，再创建日志文件，记入 `created`。
- 目标文件存在且内容会变化：用 `vault.process()` 替换托管区域，记入 `updated`。
- 目标文件存在且内容完全相同：不写文件，记入 `unchanged`。

如果 grammar 抛错，例如项目名非法，sync 会把错误写进 `report.errors`，并停止写项目文件。

## report 为什么重要

report 是同步层对外的结果契约：

```ts
{
  date,
  created,
  updated,
  unchanged,
  skipped,
  warnings,
  errors
}
```

UI 层只需要把 report 变成 Notice；测试只需要断言 report 和文件内容；未来如果要做更详细的结果面板，也可以继续复用 report。

## 这一章要记住的东西

- `sync.ts` 是业务编排层，不是 UI 层。
- 它用最小 Vault 接口降低了测试和迁移成本。
- 所有写入动作都发生在 grammar 成功之后。

## 小练习

打开 [../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts)，找到 `ensureFolderPath()`。再打开 [../../tests/plugin-project-log-sync/sync.test.ts](../../tests/plugin-project-log-sync/sync.test.ts)，找到“creates missing nested project log folders recursively”。对照看看测试如何证明递归创建文件夹有效。
