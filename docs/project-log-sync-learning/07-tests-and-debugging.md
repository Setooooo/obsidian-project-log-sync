# 07. 测试与调试路线

这一章回答一个问题：不打开 Obsidian 时，怎样验证这个插件的核心行为？

## 测试地图

插件测试在 [../../tests/plugin-project-log-sync](../../tests/plugin-project-log-sync)。

建议按模块边界阅读：

- `daily-note-grammar.test.ts`：Daily Note grammar、legacy、assignment projection、写回。
- `sync-core.test.ts`：sync core、target store seam、dry run、report。
- `sync.test.ts`：Obsidian adapter、active file 校验、Vault 读写。
- `assignment-service.test.ts`：assignment state loading 和 project options。
- `assignment-commit.test.ts`：assignment preview/apply 事务。
- `assignment-view-state.test.ts`：view reducer 和项目名规范化。
- `assignment-render.test.ts`：渲染计划。
- `preview.test.ts`：preview projection。
- `main.test.ts`：插件入口注册和命令流程。
- `plugin-bundle.test.ts`：打包产物约束。

## Harness 怎么替代 Obsidian

[../../tests/plugin-project-log-sync/harness.ts](../../tests/plugin-project-log-sync/harness.ts) 提供 fake app、fake vault、fake plugin host。它让测试可以模拟：

- 当前 active file。
- vault.read/create/process/createFolder。
- getAbstractFileByPath。
- command registration。
- view registration。

这也是为什么业务模块要尽量依赖小 interface，而不是到处直接引用完整 Obsidian `App`。

## 按问题选测试

改 Daily Note 标题或 marker 规则：

```powershell
npx tsx --test tests/plugin-project-log-sync/daily-note-grammar.test.ts
```

改 sync report 或 target store：

```powershell
npx tsx --test tests/plugin-project-log-sync/sync-core.test.ts
```

改 assignment panel 提交顺序：

```powershell
npx tsx --test tests/plugin-project-log-sync/assignment-commit.test.ts
```

改 preview 确认弹窗规则：

```powershell
npx tsx --test tests/plugin-project-log-sync/preview.test.ts
```

最后再跑完整插件测试：

```powershell
npm run test:plugin
```

## 构建和刷新插件

常用检查命令：

```powershell
npm run test:plugin
npm run test:cli
npm run typecheck
npm run build:plugin
```

如果改了插件 UI 或入口，构建后需要在 Obsidian 里刷新插件，才能看到最新 bundle。测试通过只说明 Node 层逻辑成立，不代表 Obsidian 已加载新构建。

## 手动验证路径

准备一个 Daily Note：

```markdown
### 19:46
%% project:: JavaScript %%
学习数组和对象。
```

命令同步应产生或更新：

```text
Project/JavaScript/01-日志/YYYY-MM-DD.md
```

内容应包含：

```markdown
<!-- project-log-sync:start -->
![[Daliy/YYYY-MM-DD#19:46|YYYY-MM-DD 19:46]]
<!-- project-log-sync:end -->
```

assignment panel 验证时，可以新增一个项目归属，确认 preview 里同时出现 Daily note update 和 project log create/update。

## 常见问题

### 当前文件不是 Daily Note

检查文件名是否是 `YYYY-MM-DD.md`，路径是否等于设置里的 `dailyFolder` 加文件名。判断逻辑在 [../../plugins/project-log-sync/src/sync.ts](../../plugins/project-log-sync/src/sync.ts) 和 [../../plugins/project-log-sync/src/assignment-service.ts](../../plugins/project-log-sync/src/assignment-service.ts)。

### 没有生成项目日志

先看 Daily Note 是否有隐藏 marker。legacy 可见 marker 在 sync 投影里会 warning 并跳过。

### Assignment Apply 提示外部修改

说明面板加载后 Daily Note 内容变过。重新加载 assignment panel，让 `originalContent` 与当前 Vault 内容一致。

### Preview 不能点 Apply

看 disabled reason。规则在 [../../plugins/project-log-sync/src/preview.ts](../../plugins/project-log-sync/src/preview.ts)：有 errors 不能确认，没有可写变化也不能确认。

## 这一章要记住的东西

- 测试按模块边界读，比按文件名从上到下读更快。
- fake Vault 是 Obsidian adapter 可测试的关键。
- 改源码时先跑局部测试，再跑 `npm run test:plugin`，最后按风险决定是否跑 typecheck/build。

## 小练习

读码：打开 [../../tests/plugin-project-log-sync/harness.ts](../../tests/plugin-project-log-sync/harness.ts)，找出 fake vault 的 `process()` 如何更新内存文件。

小改：任选一个模块，写一个你想新增的测试名称，例如 `preview marks warnings as non-blocking`，然后说明它属于哪个测试文件。
