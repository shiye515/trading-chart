# Tasks

## 1. Polyline geometry and rendering

- [x] 1.1 在 `drawings/polyline.ts` 实现按顺序生成开放路径相邻线段的 helper；在 `polyline.test.ts` 验证多个顶点、端点顺序、无闭合边和重复/无效点。
- [x] 1.2 在 `drawings/types.ts` 加入 `polyline` 后，在 `drawings/renderer.ts` 和 `drawings/hitTest.ts` 渲染并命中所有线段；在 `drawings/renderer.test.ts`、`drawings/hitTest.test.ts` 验证预览、各段主体及顶点句柄。

## 2. Polyline drawing integration

- [x] 2.1 在 `icons.tsx`、`DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts` 和 `layoutState.ts` 接入 variable-anchor `polyline`；在菜单、Quick Search、Object Tree 和布局测试中验证入口、类型标签和至少两个锚点的顺序往返。
- [x] 2.2 在 `TradingChart.tsx` 实现逐点添加、指针跟随预览、鼠标双击/触屏双击/Enter 完成、Escape 取消和重复终点抑制；在 `TradingChart.test.tsx` 验证两点/多点路径、少于两个不同点时不提交、Cursor/Stay in drawing mode 行为。
- [x] 2.3 在 `TradingChart.tsx` 与 drawing history 路径验证每个顶点可单独编辑、主体平移、Undo/Redo、layout save/load 和 symbol/data-source cleanup；在 `TradingChart.test.tsx` 覆盖这些生命周期。

## 3. Documentation and release note

- [x] 3.1 在 README Drawings 文档区分 Polyline 与 Brush，说明逐点操作与完成手势；新增 `.changeset/polyline-drawing-tool.md` minor changeset，运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate polyline-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：104 个 unit test files、1424 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `polyline-drawing-tool` after implementation and full verification, before creating the next change.
