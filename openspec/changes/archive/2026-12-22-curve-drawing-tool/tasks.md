# Tasks

## 1. Curve geometry and rendering

- [x] 1.1 在 `drawings/curve.ts` 实现三锚点二次 Bézier 采样；在 `curve.test.ts` 验证起终点、控制点弯曲、不同图表变换和无效锚点。
- [x] 1.2 在 `drawings/types.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 Curve geometry；在 `drawings/renderer.test.ts`、`drawings/hitTest.test.ts` 验证预览、曲线笔画、主体命中和三个锚点句柄。

## 2. Curve drawing integration

- [x] 2.1 在 `icons.tsx`、`DrawingToolMenu.tsx`、`quickSearchCommands.ts`、`ObjectTreeDialog.tsx` 和 `layoutState.ts` 接入三锚点 `curve`；在菜单、Quick Search、Object Tree 和布局测试中验证入口、类型标签及三锚点顺序往返。
- [x] 2.2 在 `TradingChart.tsx` 将 Curve 接入固定三锚点流程并提供逐步预览、第三点提交和 Escape 取消；在 `TradingChart.test.tsx` 验证三个点各自控制曲线、Cursor/Stay in drawing mode 行为。
- [x] 2.3 在 `TradingChart.tsx` 和 drawing history 验证端点/控制点编辑、主体移动、Undo/Redo、layout save/load 和 symbol/data-source cleanup；在 `TradingChart.test.tsx` 覆盖完整生命周期。

## 3. Documentation and release note

- [x] 3.1 在 README Drawings 文档说明 Curve 的三个锚点和可编辑控制点，新增 `.changeset/curve-drawing-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate curve-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：105 个 unit test files、1434 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `curve-drawing-tool` after implementation and full verification, before creating the next change.
