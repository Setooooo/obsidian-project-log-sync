# 02. 概念模型：这个插件有哪些核心数据

这一章回答：读代码前，应该先掌握哪些概念和数据形状？

## 核心概念链路

```text
active file
  -> prepared content
  -> AI raw suggestion
  -> sanitized basename
  -> editable confirmation
  -> candidate path
  -> rename original file
```

这条链路里最重要的是区分三种名字：

- `currentBasename`：当前文件名去掉 `.md` 后的名字。
- `suggestedBasename`：模型返回后被清洗过的建议名。
- `candidateBasename`：用户在确认弹窗里最终决定应用的名字。

## RenameTargetFile

[../../plugins/ai-file-renamer/src/rename-flow.ts](../../plugins/ai-file-renamer/src/rename-flow.ts) 里定义了 `RenameTargetFile`：

```ts
export interface RenameTargetFile {
  path: string;
  name: string;
  basename: string;
  extension: string;
}
```

这不是完整的 Obsidian `TFile`。它只保留重命名流程需要的字段。这样测试可以用普通对象代替真实 Obsidian 文件。

## Settings

[../../plugins/ai-file-renamer/src/settings-data.ts](../../plugins/ai-file-renamer/src/settings-data.ts) 定义设置数据：

- `baseUrl`：Responses API 兼容服务地址。
- `apiKey`：本地保存的 API key。
- `model`：用户明确填写的模型名。
- `maxContentCharacters`：发送给模型的最大字符数。

设置页 UI 在 [../../plugins/ai-file-renamer/src/settings.ts](../../plugins/ai-file-renamer/src/settings.ts)，但设置归一化在 `settings-data.ts`。这是一个很重要的拆分：UI 依赖 Obsidian，数据规则不依赖。

## PreparedContent

[../../plugins/ai-file-renamer/src/content.ts](../../plugins/ai-file-renamer/src/content.ts) 只做一件事：如果正文超出上限，就截断并返回 `truncated: true`。

这个小模块的价值是把“全文优先，但超长截断”变成一个可测试规则，而不是散落在命令回调里。

## RenameConfirmation

`RenameConfirmation` 有两个结果：

- `{ action: "apply", basename }`
- `{ action: "ignore" }`

这代表 Modal 不直接重命名文件。Modal 只告诉流程“用户决定了什么”。真正重命名仍由 `rename-flow.ts` 编排。

## 这一章要记住的东西

- 文件名建议不是直接应用，要经过清洗、校验、用户确认、冲突检查。
- 只把需要的字段抽成小 interface，会让测试和复刻更简单。
- 设置数据规则和 Obsidian 设置页 UI 是两件事。
- Modal 的输出是用户决策，不是文件系统操作。

## 小练习

1. 在 [../../plugins/ai-file-renamer/src/rename-flow.ts](../../plugins/ai-file-renamer/src/rename-flow.ts) 里找出 `RenameConfirmation` 被使用的位置。
2. 在 [../../tests/plugin-ai-file-renamer/settings-data.test.ts](../../tests/plugin-ai-file-renamer/settings-data.test.ts) 里找出 first-run 设置归一化的测试。
3. 解释为什么 `normalizeSettings(null)` 是一个真实场景。

