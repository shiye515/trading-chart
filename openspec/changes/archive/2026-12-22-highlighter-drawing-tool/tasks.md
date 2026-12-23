# Tasks

## 1. Highlighter tool registration and paint behavior

- [x] 1.1 在 `drawings/types.ts`、`icons.tsx`、`DrawingToolMenu.tsx`、`quickSearchCommands.ts`、`ObjectTreeDialog.tsx` 与 `layoutState.ts` 注册 `highlighter`；在 `DrawingToolMenu.test.tsx`、`quickSearchCommands.test.ts` 和 `layoutState.test.ts` 验证菜单/search/variable-anchor round-trip。
- [x] 1.2 在 `drawings/renderer.ts` 为 Highlighter 复用 Brush polyline、使用 8 CSS px/35% opacity；在 `renderer.test.ts` 验证宽笔迹、半透明样式和单路径绘制。

## 2. Highlighter gesture integration

- [x] 2.1 在 `TradingChart.tsx` 复用 Brush pointer sampling/preview/cancel/commit，区分 `brush` 与 `highlighter` 类型；在 `hitTest.ts`/`hitTest.test.ts` 验证整笔选择，在 `TradingChart.test.tsx` 验证鼠标/触摸、tiny-stroke rejection、Escape/cancel、Stay in drawing mode、移动、Undo/Redo 和 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README Annotation tools 说明 Highlighter 宽半透明笔迹与手势，新增 `.changeset/highlighter-drawing-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate highlighter-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：99 个测试文件、1362 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `highlighter-drawing-tool` after implementation and full verification, before creating the next change.
