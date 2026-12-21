# Tasks

## 1. Fibonacci Fan geometry

- [x] 1.1 在 `drawings/fibonacciFan.ts` 实现 ratios、目标价格和投影射线；在 `fibonacciFan.test.ts` 验证线性/对数目标、方向、边缘投影和非法 log 价格。

## 2. Drawing integration

- [x] 2.1 在 `drawings/types.ts`、`renderer.ts`、`hitTest.ts` 和 `layoutState.ts` 接入 `fibonacciFan`；在 drawing renderer/hit/layout tests 验证预览、标签、命中、两个锚点和持久化。
- [x] 2.2 在 `LeftToolbar.tsx` 和 `quickSearchCommands.ts` 添加独立入口；在 toolbar/quick-search/root tests 验证两点创建、编辑、Undo/Redo 和布局保存恢复。

## 3. Documentation and package

- [x] 3.1 更新 README Fibonacci tools，新增 `.changeset/fibonacci-fan-tool.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 创建上升和下降 Fibonacci Fan，切换线性/对数比例并验证三条射线与标签；保存截图并恢复默认 DEMO。
  - Playground 创建上升与下降 Fan，5m 线性及 1h 对数视图均有三条 ratio rays，并在 Object Tree 显示两项；最后恢复默认 24×7 DEMO。截图：`fibonacci-fan-5m.png`、`fibonacci-fan-log-1h.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate fibonacci-fan-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：78 个测试文件、1010 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
