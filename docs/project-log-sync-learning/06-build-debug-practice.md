# 06. 构建、刷新与练习

这一章回答一个问题：代码写好了以后，怎样让 Obsidian 真正运行新插件，并排查“没有反应”的情况？

## 构建命令

插件源码在：

```text
plugins/project-log-sync
```

构建输出在：

```text
.obsidian/plugins/project-log-sync
```

运行：

```powershell
npm run build:plugin
```

会把 TypeScript 打包成 Obsidian 能加载的 `main.js`，并复制 `manifest.json` 和 `styles.css`。

## 为什么构建后还要刷新插件

Obsidian 加载插件后，命令回调会停留在当前运行中的插件实例里。即使你重新构建了 `.obsidian/plugins/project-log-sync/main.js`，Obsidian 也不一定自动重新执行新的代码。

所以构建后通常要做一次：

- 在 Obsidian 第三方插件设置里关闭再开启 `Project Log Sync`。
- 或使用 `Ctrl+R` 重新加载 Obsidian。
- 或完全重启 Obsidian。

如果你仍然看到旧 Notice，优先怀疑插件实例没刷新，而不是源码没有改。

## 常用检查命令

插件侧测试：

```powershell
npm run test:plugin
```

TypeScript 类型检查：

```powershell
npx tsc --noEmit
```

插件构建：

```powershell
npm run build:plugin
```

全量测试：

```powershell
npm test
```

## 手动验证路径

准备一篇 Daily Note：

```text
Daliy/2026-06-03.md
```

写入：

```markdown
### 19:46
%% project:: JavaScript %%
学习数组和对象。
```

在 Obsidian 中打开这篇笔记，运行命令：

```text
Project Log Sync: Sync current daily note
```

预期生成或更新：

```text
Project/JavaScript/01-日志/2026-06-03.md
```

## 常见问题

### 运行命令后提示旧文案

如果 Notice 仍然是类似“sync logic comes next”的旧文案，说明 Obsidian 多半还在运行旧插件实例。先重新加载插件，再确认构建产物里的 `main.js` 是否已经更新。

### 当前文件不是 Daily Note

当前版本只接受：

```text
Daliy/YYYY-MM-DD.md
```

如果文件在别的目录，或文件名不是日期格式，会返回 `Current file is not a daily note`。

### 没有生成项目日志

检查 Daily 里是否有隐藏标记：

```markdown
%% project:: JavaScript %%
```

旧格式：

```markdown
### 19:46 [project:: JavaScript]
```

当前版本只 warning 并跳过，不会同步。

## 练习路线

1. 先读 [../../plugins/project-log-sync/src/main.ts](../../plugins/project-log-sync/src/main.ts)，确认命令入口。
2. 再读 [../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts)，画出 report 在哪里被填充。
3. 修改一篇 Daily Note，加入两个项目名，运行插件命令，观察两个项目日志文件。
4. 人为写一个非法项目名 `Java|Script`，观察错误 Notice，再回到 [../../plugins/project-log-sync/src/daily-note-grammar.ts](../../plugins/project-log-sync/src/daily-note-grammar.ts) 找到规则。
5. 在已有项目日志 marker 外写一句手动复盘，再运行同步，确认手写内容保留。

## 这一章要记住的东西

- 构建更新磁盘文件，刷新插件更新 Obsidian 运行实例。
- 自动测试负责核心逻辑，手动验证负责插件加载和 UI 入口。
- 遇到“没有反应”，先分清是同步逻辑问题还是插件加载问题。
