# Tasks

## 1. Per-tool session default state

- [x] 1.1 在 `TradingChart.tsx` 添加按 `LineStyleDrawingType` 键控的组件实例样式默认状态和 set/reset callbacks；在 `TradingChart.test.tsx` 验证每种工具类型互相隔离、reset 清除覆盖值及重挂载后 defaults 为空。

## 2. Style editor and Object Tree

- [x] 2.1 在 `ui/LineDrawingStyleEditor.tsx` 增加“用于此工具后续绘图”选项并将选择传给 `ObjectTreeDialog.tsx`；在 `LineDrawingStyleEditor.test.tsx` 和 `ObjectTreeDialog.test.tsx` 验证勾选保存、未勾选和 Reset default 行为。
- [x] 2.2 在 `TradingChart.tsx` 的 style update callback 中将勾选的样式存为选中对象类型的 session default；在 `TradingChart.test.tsx` 验证既有对象样式只按明确保存更新，default 本身不增加 history 步骤。

## 3. Apply defaults on new drawings

- [x] 3.1 在 `TradingChart.tsx` 的 drawing commit 流程按工具类型应用 session default，否则使用内置样式；在 `TradingChart.test.tsx` 验证后续同类绘图使用 default、不同工具隔离、清除后恢复内置值且既有对象不变。

## 4. Documentation and release note

- [x] 4.1 在 README Drawings 文档说明可为后续同类线绘图设会话默认值及清除方式，新增 `.changeset/drawing-style-defaults.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate drawing-style-defaults --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1460 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `drawing-style-defaults` after implementation and full verification, before creating the next change.
