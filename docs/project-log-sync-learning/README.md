# Project Log Sync 插件源码导读

这组文档带你从顶层理解当前 Obsidian 插件版 `Project Log Sync`。它的核心目标是：你只在 Daily Note 里写当天记录，插件把带项目标记的时间段同步成项目日志里的 Obsidian 嵌入链接。

## 你将学到什么

- Obsidian 如何加载插件，`main.ts` 为什么只做很薄的入口工作。
- 一次命令从命令面板触发后，怎样一路走到 `syncCurrentDailyNote()`。
- `daily-note-grammar.ts` 如何把 Daily Note 文本解析成 grammar，再投影成结构化 entry。
- `writer.ts` 如何只替换自动托管区域，保留项目日志里的手写内容。
- `sync.ts` 如何把 Obsidian Vault 读写和纯逻辑连接起来。
- 测试 harness 如何模拟 Obsidian，让核心逻辑能在 Node 测试中验证。

## 推荐阅读顺序

- [01-plugin-system-view.md](01-plugin-system-view.md)：先建立插件整体心智模型。
- [02-command-runtime-path.md](02-command-runtime-path.md)：跟着一次命令调用读代码。
- [03-parser-and-writer.md](03-parser-and-writer.md)：理解 Daily Note grammar 和项目日志 writer 两个纯逻辑核心。
- [04-sync-and-vault-adapter.md](04-sync-and-vault-adapter.md)：理解同步编排和 Vault 写入。
- [05-test-harness.md](05-test-harness.md)：理解为什么不用打开 Obsidian 也能测插件逻辑。
- [06-build-debug-practice.md](06-build-debug-practice.md)：学习构建、刷新插件和排查常见问题。

## 源码地图

- 插件入口：[../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)
- 设置页：[../../plugins/project-log-sync/src/settings.ts](../../plugins/project-log-sync/src/settings.ts)
- 同步编排：[../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts)
- Daily 解析：[../../plugins/project-log-sync/src/daily-note-grammar.ts](../../plugins/project-log-sync/src/daily-note-grammar.ts)
- 项目日志生成：[../../plugins/project-log-sync/src/writer.ts](../../plugins/project-log-sync/src/writer.ts)
- Notice 文案：[../../plugins/project-log-sync/src/notice.ts](../../plugins/project-log-sync/src/notice.ts)
- 插件测试：[../../tests/plugin-project-log-sync](../../tests/plugin-project-log-sync)

## 建议学习方式

先不要急着改功能。每章读完后，打开对应源码文件，把文档里的运行路径在代码中重新走一遍。等你能用自己的话讲清楚“当前文件如何变成项目日志文件”时，再进入第 6 章做练习。

常用验证命令：

```powershell
npm run test:plugin
npx tsc --noEmit
npm run build:plugin
```
