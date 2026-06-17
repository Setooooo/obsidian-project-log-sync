# 05. 测试 Harness：不用打开 Obsidian 也能测插件

这一章回答一个问题：插件依赖 Obsidian，为什么还能在 Node 测试里跑？

## Harness 的目标

测试 harness 在 [../../tests/plugin-project-log-sync/harness.ts](../../tests/plugin-project-log-sync/harness.ts)。

它做的不是完整模拟 Obsidian，而是只模拟 `sync.ts` 需要的最小能力：

- fake active file。
- fake vault。
- 内存文件 Map。
- 文件读写断言工具。

这正好对应 `sync.ts` 的最小接口设计。

## fake active file

`createActiveFile(path)` 会把一个 vault path 转成类似 Obsidian `TFile` 的对象：

```ts
{
  path: "Daliy/2026-06-03.md",
  name: "2026-06-03.md",
  extension: "md",
  basename: "2026-06-03"
}
```

`sync.ts` 需要用 `basename` 判断日期，用 `path` 判断路径是否匹配 Daily 文件夹。

## fake vault

`createHarnessVault(files)` 用内存 Map 存文件内容。它暴露的 `vault` 有这些方法：

- `read(file)`：读取 Map 里的内容。
- `create(path, content)`：创建新文件。
- `process(file, updater)`：读取当前内容，调用 updater，再保存结果。
- `createFolder(path)`：创建文件夹记录。
- `getAbstractFileByPath(path)`：判断文件或文件夹是否存在。

这组方法正好能替代 Obsidian Vault 给 `syncCurrentDailyNote()` 使用。

## 测试覆盖什么

插件测试在 [../../tests/plugin-project-log-sync](../../tests/plugin-project-log-sync)。

主要覆盖三类：

- `daily-note-grammar.test.ts` 和 `parser-writer.test.ts`：纯逻辑测试，验证 Daily Note grammar 和写 Markdown。
- `sync.test.ts`：harness 驱动测试，验证同步行为和文件结果。
- `main.test.ts`：Notice 文案测试，验证 report 到提示语的转换。

这些测试让核心行为不依赖手动打开 Obsidian。

## Harness 的边界

Harness 不模拟：

- Obsidian 命令面板。
- 插件设置 UI。
- 真实 Notice 弹窗。
- Obsidian 的完整文件索引系统。

这是刻意的。测试只覆盖业务正确性，UI 可加载性由手动验证和构建产物确认。

## 为什么这个方法适合插件开发

Obsidian 插件的问题通常有两类：

- 业务逻辑问题：解析错、路径错、写入错。
- 加载环境问题：插件没有刷新、构建产物没更新、命令还在旧实例。

Harness 让第一类问题可以自动测试。第二类问题则通过 `npm run build:plugin` 和插件重载来验证。

## 这一章要记住的东西

- Harness 是“最小可用环境”，不是完整 Obsidian。
- `sync.ts` 的最小接口让 harness 变得简单。
- 好的 harness 能把插件业务逻辑从 UI 手动验证里解放出来。

## 小练习

运行：

```powershell
npm run test:plugin
```

然后打开 [../../tests/plugin-project-log-sync/sync.test.ts](../../tests/plugin-project-log-sync/sync.test.ts)，找一个创建文件的测试，跟着 `createHarnessVault()` 的初始文件 Map 推演最终 Map 里会多出哪些路径。
