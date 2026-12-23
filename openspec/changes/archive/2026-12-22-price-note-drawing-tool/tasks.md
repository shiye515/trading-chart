# Tasks

## 1. Price Note content and text-entry flow

- [x] 1.1 在 `drawings/priceNote.ts` 组合主轴格式化价格与可选说明，并复用 Callout 两锚点几何；在 `priceNote.test.ts` 验证有说明/空说明、换行和价格变化后的标签内容。
- [x] 1.2 扩展 `TextAnnotationDialog.tsx` 的 `allowEmpty` 行为；在 `TradingChart.tsx` 实现 Price Note 两点预览、保存文字或空说明创建、Cancel 无对象返回 Cursor；在 `TextAnnotationDialog.test.tsx` 和 `TradingChart.test.tsx` 验证三种流程。

## 2. Price Note drawing integration

- [x] 2.1 在 `drawings/types.ts`、`icons.tsx`、`DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入双锚点 `priceNote`；在菜单/search/layout、renderer/hit-test 和 `TradingChart.test.tsx` 验证自动价格+说明、空说明、轴格式更新、文本编辑、双锚点/主体移动、Undo/Redo 与 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README Annotation tools 文档说明 Price Note 双锚点、始终显示价格和可选说明，新增 `.changeset/price-note-drawing-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate price-note-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `price-note-drawing-tool` after implementation and full verification, before creating the next change.
