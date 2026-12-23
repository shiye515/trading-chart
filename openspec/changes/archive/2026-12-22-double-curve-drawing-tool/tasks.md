# Tasks

## 1. Double Curve geometry and rendering

- [x] 1.1 在 `drawings/doubleCurve.ts` 复用 Curve sampler 生成两条共享端点、独立控制点的路径；在 `doubleCurve.test.ts` 验证四锚点映射、共同端点、两条曲线的独立弯曲和无效锚点。
- [x] 1.2 在 `drawings/types.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 Double Curve 两条路径；在 `drawings/renderer.test.ts`、`drawings/hitTest.test.ts` 验证预览、两条笔画、任一曲线主体命中和四个锚点句柄。

## 2. Double Curve drawing integration

- [x] 2.1 在 `icons.tsx`、`DrawingToolMenu.tsx`、`quickSearchCommands.ts`、`ObjectTreeDialog.tsx` 和 `layoutState.ts` 接入四锚点 `doubleCurve`；在菜单、Quick Search、Object Tree 和布局测试中验证入口、类型标签与四锚点顺序往返。
- [x] 2.2 在 `TradingChart.tsx` 将 Double Curve 接入固定四锚点流程，并提供端点/控制点逐步预览、第四点提交和 Escape 取消；在 `TradingChart.test.tsx` 验证预览/取消、四点提交及 Cursor/Stay in drawing mode 行为。
- [x] 2.3 在 `TradingChart.tsx` 和 drawing history 验证两端点与两个控制点独立编辑、整体移动、Undo/Redo、layout save/load 和 symbol/data-source cleanup；在 `TradingChart.test.tsx` 覆盖完整生命周期。

## 3. Documentation and release note

- [x] 3.1 在 README Drawings 文档说明 Double Curve 的共享端点和两个独立控制点，新增 `.changeset/double-curve-drawing-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate double-curve-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：106 个 unit test files、1444 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `double-curve-drawing-tool` after implementation and full verification, before creating the next change.
