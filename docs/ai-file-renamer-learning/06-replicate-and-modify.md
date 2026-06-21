# 06. 复刻与小改：怎么用这套结构写下一个插件

这一章回答：读懂后，如何自己改这个插件，或复刻一个新的 Obsidian 命令型插件？

## 复刻一个新命令插件的最小结构

可以把 `AI File Renamer` 当作模板，但不要复制全部功能。最小结构通常是：

```text
plugins/<new-plugin>/
  manifest.json
  styles.css
  src/
    main.ts
    settings-data.ts
    settings.ts
    <feature-flow>.ts
    <pure-rules>.ts
tests/plugin-<new-plugin>/
  <feature-flow>.test.ts
  <pure-rules>.test.ts
```

如果有 UI，再加一个 Modal 文件；如果有外部 API，再加一个 client 文件。

## 改这个插件的推荐顺序

做小改动时，不要直接冲进 `main.ts`。推荐顺序：

1. 先找规则属于哪一层。
2. 先写或修改对应测试。
3. 改纯逻辑模块。
4. 如果需要，再改 Obsidian 边界层。
5. 跑 focused 测试，再跑完整验证。

例如：想把文件名最大长度从 40 改成可配置。

优先读：

- [../../plugins/ai-file-renamer/src/settings-data.ts](../../plugins/ai-file-renamer/src/settings-data.ts)
- [../../plugins/ai-file-renamer/src/filename.ts](../../plugins/ai-file-renamer/src/filename.ts)
- [../../tests/plugin-ai-file-renamer/filename.test.ts](../../tests/plugin-ai-file-renamer/filename.test.ts)
- [../../tests/plugin-ai-file-renamer/settings-data.test.ts](../../tests/plugin-ai-file-renamer/settings-data.test.ts)

## 三个建议小改

### 小改 1：支持自定义文件名最大长度

学习点：设置数据如何影响纯规则。

你需要思考：

- `validateFilenameSuggestion` 是否应该接收配置？
- `rename-modal-state.ts` 如何拿到配置？
- 测试应该从哪一层开始写？

### 小改 2：给 prompt 增加用户自定义风格

学习点：设置页、prompt 构造、请求测试如何联动。

你需要思考：

- 设置字段放在 `settings-data.ts`。
- UI 放在 `settings.ts`。
- prompt 文案放在 `buildRenamePrompt`。
- 测试放在 `ai-client.test.ts`。

### 小改 3：增加“复制建议名”按钮

学习点：Modal 只负责用户交互，不改业务流程。

你需要思考：

- 按钮应该在 `rename-modal.ts`。
- 是否需要纯函数测试？
- 是否需要触碰 `rename-flow.ts`？

## 复刻插件时最容易犯的错

- 把所有逻辑写进 `main.ts`，导致测试困难。
- 在 Modal 里直接改文件，导致流程边界混乱。
- 用真实 API 做自动测试，导致测试慢且不稳定。
- 忘记把新插件加到 [../../esbuild.config.mjs](../../esbuild.config.mjs)。
- 忘记把源码和测试加到 [../../tsconfig.json](../../tsconfig.json)。
- 只测 happy path，不测无活动文件、缺配置、冲突、异步切换。

## 以后写代码时怎么用

当你要写一个新的 Obsidian 命令型插件，可以先问这几个问题：

1. 用户从哪个命令触发？
2. 哪些东西必须从 Obsidian runtime 取得？
3. 哪些规则可以做成纯函数？
4. 外部 API 能否用可注入函数 mock？
5. UI 返回的是“用户决策”，还是直接做副作用？
6. 哪个测试证明异步期间不会误改错误对象？

## 这一章要记住的东西

- 复刻的不是文件名，而是边界拆分方式。
- 先改测试，再改纯逻辑，最后改 UI 和 Obsidian 边界。
- 每个外部依赖都应该有一个可替换的接缝。
- 小插件也要有明确的安全边界。

## 小练习

1. 任选一个“小改”，先写出你会改的文件列表。
2. 给这个小改写 3 个测试名，不需要实现。
3. 用一句话说明：这个小改有没有改变 `runAiFileRenameCommand` 的接口？

