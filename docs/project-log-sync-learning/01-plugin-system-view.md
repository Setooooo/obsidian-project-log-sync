# 01. 插件系统大图

这一章回答一个问题：`Project Log Sync` 在 Obsidian 插件系统里到底站在哪个位置？

## 一句话模型

这个插件不是一个独立脚本，而是一个 Obsidian 插件入口加一组可测试的同步模块：

```mermaid
flowchart TD
  A["Obsidian 加载插件"] --> B["main.ts 注册命令和设置页"]
  B --> C["用户运行 Sync current daily note"]
  C --> D["sync.ts 编排一次同步"]
  D --> E["daily-note-grammar.ts 解析 Daily Note"]
  D --> F["writer.ts 生成项目日志内容"]
  D --> G["Vault 读写项目日志文件"]
  D --> H["notice.ts 生成 Notice 文案"]
```

你可以把它想成三层：

- Obsidian 入口层：负责插件生命周期、命令、Notice、设置页。
- 同步编排层：负责校验当前文件、读写 Vault、组织 report。
- 纯逻辑层：负责解析 Markdown 和生成 Markdown，不依赖 Obsidian。

## 当前运行入口

插件入口在 [../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)。

Obsidian 加载插件时会创建 `ProjectLogSyncPlugin` 实例，然后调用它的 `onload()`。当前 `onload()` 做三件事：

1. `loadSettings()`：读取用户保存过的设置，并用默认值补齐。
2. `addCommand()`：注册命令 `Sync current daily note`。
3. `addSettingTab()`：注册插件设置页。

这就是入口层的边界：它知道 Obsidian API，但不自己解析 Markdown，也不自己写项目日志。

## 设置如何进入同步逻辑

默认设置在 [../../plugins/project-log-sync/src/settings.ts](../../plugins/project-log-sync/src/settings.ts)：

```ts
{
  dailyFolder: "Daliy",
  projectRootFolder: "Project",
  projectLogFolder: "01-日志"
}
```

这三个值决定同步路径：

```text
Daliy/YYYY-MM-DD.md
Project/<项目名>/01-日志/YYYY-MM-DD.md
```

设置页只负责读写这些字符串。真正使用这些设置的是 `syncCurrentDailyNote()`。

## 为什么入口层要薄

`main.ts` 里最重要的设计是“薄入口”：

- 它从 Obsidian 拿 `this.app` 和当前文件。
- 它把参数交给 `syncCurrentDailyNote()`。
- 它把 report 交给 `formatSyncNotice()`。

这让插件的业务逻辑可以离开 Obsidian UI 独立测试。如果以后要新增状态栏按钮或自动同步，入口可以增加，但 `daily-note-grammar.ts` 和 `writer.ts` 不需要跟着变。

## 这一章要记住的东西

- `main.ts` 是 Obsidian 世界和业务逻辑世界的分界点。
- `sync.ts` 才是一次同步的主流程。
- `daily-note-grammar.ts` 和 `writer.ts` 是纯逻辑模块，越不依赖 Obsidian，越容易测试。

## 小练习

打开 [../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)，找到 `addCommand()`。试着用自己的话说出：命令被点击以后，传给 `syncCurrentDailyNote()` 的三个参数分别是什么。
