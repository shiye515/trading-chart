# Tasks

## 1. Gann Fan geometry and drawing integration

- [x] 1.1 在 `drawings/gannFan.ts` 实现九个角度的两锚点投影；在 `gannFan.test.ts` 验证 1x1 校准、上升/下降方向、线性/对数模式、无效锚点与非有限目标。
- [x] 1.2 在 `drawings/types.ts`、`icons.tsx`、`LeftToolbar.tsx`、`TradingChart.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 `gannFan`；在 renderer、hit-test、toolbar、Quick Search、layout 和 `TradingChart.test.tsx` 验证九条射线、预览/取消、锚点编辑、离屏投影、Object Tree 与布局恢复。

## 2. Documentation and package release note

- [x] 2.1 在 README 绘图工具文档说明 Gann Fan 锚点校准、九个 ratio 与价格轴行为，新增 `.changeset/gann-fan-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check`、`openspec validate gann-fan-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：93 个测试文件、1294 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 仅建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `gann-fan-tool` after implementation and full verification, before creating the next change.
