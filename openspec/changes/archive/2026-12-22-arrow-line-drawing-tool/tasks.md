# Tasks

## 1. Arrow line geometry and rendering

- [x] 1.1 在 `drawings/arrowLine.ts` 实现从两个屏幕端点生成箭线杆和箭头三角形；在 `arrowLine.test.ts` 验证四方向箭头、短线缩放、共点/无效坐标和箭头端点。
- [x] 1.2 在 `drawings/renderer.ts` 为 Arrow line 提供提交与预览渲染；在 `drawings/renderer.test.ts` 验证杆线止于箭头底边、箭尖朝向第二锚点、预览样式和裁剪。

## 2. Arrow line drawing integration

- [x] 2.1 在 `drawings/types.ts`、`icons.tsx`、`DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/hitTest.ts` 和 `TradingChart.tsx` 接入双锚点 `arrowLine`；在菜单/search/layout、hit-test 和 `TradingChart.test.tsx` 验证两次点击预览/提交、Escape/短线取消、方向与箭头尖端、端点/主体移动、Undo/Redo 和 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README Drawings 文档说明 Arrow line 与 Arrow marker 的区别及双锚点操作，新增 `.changeset/arrow-line-drawing-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate arrow-line-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：103 个 unit test files、1412 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `arrow-line-drawing-tool` after implementation and full verification, before creating the next change.
