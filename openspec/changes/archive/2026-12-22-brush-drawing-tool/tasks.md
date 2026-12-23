# Tasks

## 1. Brush path geometry and sampling

- [x] 1.1 在 `drawings/brush.ts` 实现自由手绘点采样/去重与路径几何；在 `brush.test.ts` 验证 2 CSS px 采样阈值、8 CSS px 最小路径、raw anchor 投影和无效点过滤。

## 2. Brush chart integration

- [x] 2.1 在 `drawings/types.ts`、`icons.tsx`、`DrawingToolMenu.tsx`、`TradingChart.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 `brush`；在 renderer/hit-test/layout tests 验证 polyline、命中和可变锚点保存，并在 `TradingChart.test.tsx` 验证 mouse/touch stroke、preview/release/cancel、Cursor/stay mode、整体移动、Undo/Redo 和 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README Annotation tools 说明 Brush 按下/拖动/释放、移动和取消行为，新增 `.changeset/brush-drawing-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate brush-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：99 个测试文件、1358 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `brush-drawing-tool` after implementation and full verification, before creating the next change.
