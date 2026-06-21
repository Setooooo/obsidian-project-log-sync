# 05. 测试与调试：如何不用打开 Obsidian 也能验证插件

这一章回答：这类 Obsidian 插件该怎么测试，出问题时从哪里开始查？

## 测试地图

测试目录是 [../../tests/plugin-ai-file-renamer](../../tests/plugin-ai-file-renamer)。

主要测试文件：

- [../../tests/plugin-ai-file-renamer/rename-flow.test.ts](../../tests/plugin-ai-file-renamer/rename-flow.test.ts)：核心命令流程。
- [../../tests/plugin-ai-file-renamer/ai-client.test.ts](../../tests/plugin-ai-file-renamer/ai-client.test.ts)：prompt、请求体、响应解析、HTTP 错误。
- [../../tests/plugin-ai-file-renamer/filename.test.ts](../../tests/plugin-ai-file-renamer/filename.test.ts)：文件名清洗、校验、路径生成。
- [../../tests/plugin-ai-file-renamer/rename-modal-state.test.ts](../../tests/plugin-ai-file-renamer/rename-modal-state.test.ts)：弹窗 apply 按钮的状态规则。
- [../../tests/plugin-ai-file-renamer/settings-data.test.ts](../../tests/plugin-ai-file-renamer/settings-data.test.ts)：设置默认值和 first-run。
- [../../tests/plugin-ai-file-renamer/plugin-bundle.test.ts](../../tests/plugin-ai-file-renamer/plugin-bundle.test.ts)：构建产物不要动态 import Obsidian。

## 测试思路

这个插件的测试核心是：把 Obsidian 运行时留在边界，把真正的判断拆成纯函数或可注入函数。

`rename-flow.test.ts` 里的 `createRuntime(...)` 是重点。它构造了一个假的 runtime：

- 假的 `getActiveFile`
- 假的 `readFile`
- 假的 `suggestFilename`
- 假的 `confirmRename`
- 假的 `renameFile`
- 收集 `notice`

这让核心流程可以在 Node 里跑，不需要启动 Obsidian。

## 调试路线

如果命令没有出现：

1. 看 [../../plugins/ai-file-renamer/manifest.json](../../plugins/ai-file-renamer/manifest.json) 是否构建到 `.obsidian/plugins/ai-file-renamer/manifest.json`。
2. 看 [../../plugins/ai-file-renamer/src/main.ts](../../plugins/ai-file-renamer/src/main.ts) 里的 `addCommand`。
3. 运行 `npm run build:plugin`。

如果命令出现但不能请求 AI：

1. 看设置页是否填了 `baseUrl`、`apiKey`、`model`。
2. 看 `ai-client.ts` 里最终 URL 是不是 `${baseUrl}/responses`。
3. 用 `ai-client.test.ts` 的请求体断言对照真实配置。

如果模型返回了名字但不能应用：

1. 看文件名是否被 `sanitizeFilenameSuggestion` 清洗。
2. 看 `validateFilenameSuggestion` 是否拒绝了名字。
3. 看 `pathExists` 是否发现同目录冲突。
4. 看 Modal 的错误信息是否来自 `getRenameModalValidation`。

## 常用命令

```powershell
npx tsx --test tests/plugin-ai-file-renamer/*.test.ts
npm run test:plugin
npm run typecheck
npm run build:plugin
npm run check
```

## 这一章要记住的东西

- 测试不是只测函数，也是在记录设计边界。
- Obsidian 运行时对象越少进入核心逻辑，测试越容易。
- 失败时先定位层：命令注册、设置、API、Modal、文件名规则、重命名。
- `npm run check` 是源码改动后的完整确认。

## 小练习

1. 给 `filename.test.ts` 增加一个你认为应该禁止的文件名案例，只写测试名和输入输出。
2. 找出 `rename-flow.test.ts` 里哪个测试证明“切换活动文件不会误改目标”。
3. 解释 `plugin-bundle.test.ts` 为什么要读取 `.obsidian/plugins/ai-file-renamer/main.js`。

