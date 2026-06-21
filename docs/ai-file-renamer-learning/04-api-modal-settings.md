# 04. API、Modal、Settings：三个外部边界怎么接

这一章回答：插件如何接入大模型 API、Obsidian 弹窗和设置页？

## Responses API 边界

AI 请求在 [../../plugins/ai-file-renamer/src/ai-client.ts](../../plugins/ai-file-renamer/src/ai-client.ts)。

它做三件事：

1. `buildRenamePrompt(...)`：把路径、当前文件名、正文、截断状态写进 prompt。
2. `requestFilenameSuggestion(...)`：用 `requestUrl` 调用 `${baseUrl}/responses`。
3. `parseResponsesFilename(...)`：从 Responses API 响应中解析 `{ "filename": "..." }`。

请求体使用 `text.format` 的 JSON schema，要求模型只返回：

```json
{ "filename": "AI File Renamer" }
```

测试在 [../../tests/plugin-ai-file-renamer/ai-client.test.ts](../../tests/plugin-ai-file-renamer/ai-client.test.ts)。这个测试不打真实 API，而是传入假的 `requestUrl`。

## Modal 边界

弹窗在 [../../plugins/ai-file-renamer/src/rename-modal.ts](../../plugins/ai-file-renamer/src/rename-modal.ts)。

它显示：

- 原始文件路径。
- 截断提示。
- 可编辑的新文件名输入框。
- `Ignore` 和 `Apply` 按钮。

它不直接调用 AI，也不直接重命名文件。它只 resolve 一个 `RenameConfirmation`。

## 为什么有 rename-modal-state.ts

[../../plugins/ai-file-renamer/src/rename-modal-state.ts](../../plugins/ai-file-renamer/src/rename-modal-state.ts) 是从 Modal 中抽出来的纯逻辑：

- 文件名是否合法。
- 是否和同目录已有文件冲突。
- Apply 按钮是否可用。
- 错误信息应该显示什么。

这样做的好处是不用在测试里启动 Obsidian Modal，也能验证弹窗核心判断。对应测试在 [../../tests/plugin-ai-file-renamer/rename-modal-state.test.ts](../../tests/plugin-ai-file-renamer/rename-modal-state.test.ts)。

## Settings 边界

设置分成两层：

- [../../plugins/ai-file-renamer/src/settings-data.ts](../../plugins/ai-file-renamer/src/settings-data.ts)：默认值和归一化规则。
- [../../plugins/ai-file-renamer/src/settings.ts](../../plugins/ai-file-renamer/src/settings.ts)：Obsidian 设置页 UI。

这也是一个可以复刻的模式：先写纯数据规则，再写 UI，把 UI 当作边界层。

## 这一章要记住的东西

- API 客户端通过传入 `requestUrl` 来测试，不打真实网络。
- Modal 只返回用户决策，不直接改文件。
- 弹窗状态判断要尽量抽成纯函数。
- 设置页 UI 和设置数据规则分开。

## 小练习

1. 在 `ai-client.test.ts` 里找出请求体断言，确认 `throw: false` 为什么存在。
2. 在 `rename-modal-state.test.ts` 里找出冲突路径测试。
3. 设计一个小改动：设置页增加“文件名最短长度”，你会先改 `settings-data.ts` 还是 `settings.ts`？为什么？

