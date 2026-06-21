# 03. 命令运行路径：从命令面板到重命名

这一章回答：用户运行 `Suggest AI filename for current note` 后，代码按什么顺序执行？

## 运行链路

```text
main.ts addCommand callback
  -> runAiFileRenameCommand(...)
  -> getActiveFile()
  -> vault.cachedRead(originalFile)
  -> prepareContentForModel(...)
  -> requestFilenameSuggestion(...)
  -> confirmAiFileRename(...)
  -> buildCandidatePath(...)
  -> fileManager.renameFile(originalFile, newPath)
```

## 第一步：插件入口注册命令

入口在 [../../plugins/ai-file-renamer/src/main.ts](../../plugins/ai-file-renamer/src/main.ts)。

`onload()` 做两件事：

- `await this.loadSettings()`
- `this.addCommand(...)`

命令回调里没有直接写所有逻辑，而是调用 `runAiFileRenameCommand<TFile>(...)`，并把 Obsidian 能力包装成函数传进去。

例如：

- `getActiveFile: () => this.app.workspace.getActiveFile()`
- `readFile: (file) => this.app.vault.cachedRead(file)`
- `renameFile: (file, newPath) => this.app.fileManager.renameFile(file, newPath)`

## 第二步：核心流程锁定原始文件

核心流程在 [../../plugins/ai-file-renamer/src/rename-flow.ts](../../plugins/ai-file-renamer/src/rename-flow.ts)。

关键语句是：

```ts
const originalFile = activeFile;
```

这解决了异步请求的问题：用户在等待 AI 返回时可能切换到别的文件，但确认后仍然只重命名命令启动时的原始文件。

对应测试在 [../../tests/plugin-ai-file-renamer/rename-flow.test.ts](../../tests/plugin-ai-file-renamer/rename-flow.test.ts)：`renames the original file even if active file changes while waiting`。

## 第三步：停止条件

流程在这些情况会提前停止：

- 没有活动文件。
- 当前文件不是 Markdown。
- `baseUrl`、`apiKey`、`model` 没配齐。
- 用户忽略建议。
- 文件名不合法。
- 同目录目标文件已存在。

这些停止条件不是 UI 细节，而是数据安全边界。尤其是同名冲突和原始文件锁定，都是为了避免误改文件。

## 第四步：重命名由 FileManager 完成

最终使用的是 `app.fileManager.renameFile(file, newPath)`，而不是直接用 vault rename。原因是 Obsidian 的 `FileManager` 更符合用户对“重命名笔记”的预期，尤其是链接更新等 Obsidian 行为。

## 这一章要记住的东西

- `main.ts` 负责接 Obsidian，`rename-flow.ts` 负责业务顺序。
- 异步操作前要锁定原始文件。
- 每个提前 return 都对应一个安全边界。
- 最终重命名只在用户确认后发生。

## 小练习

1. 从 `addCommand` 开始，手动画一次函数调用顺序。
2. 在 `rename-flow.test.ts` 里找出“缺配置”“超长截断”“冲突阻止”的测试。
3. 设计一个小改动：如果用户确认后新名字等于原路径，应该提示什么？先写测试名，不急着实现。

