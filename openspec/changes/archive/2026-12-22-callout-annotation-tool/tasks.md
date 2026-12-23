# Tasks

## 1. Callout geometry and text-entry flow

- [x] 1.1 在 `drawings/callout.ts` 实现文本框矩形和 target-to-nearest-edge connector；在 `callout.test.ts` 验证上/下/左/右和重叠锚点、动态文本尺寸、边界命中与无效几何。
- [x] 1.2 扩展 `TextAnnotationDialog.tsx` 支持 Callout 标题；在 `TradingChart.tsx` 实现两点预览后打开文本编辑器、保存非空 Callout、取消/空文本无对象返回 Cursor；在 `TextAnnotationDialog.test.tsx` 和 `TradingChart.test.tsx` 验证保存/取消两条流程。

## 2. Callout drawing integration

- [x] 2.1 在 `drawings/types.ts`、`icons.tsx`、`DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 `callout`；在菜单/search/layout、renderer/hit-test 和 `TradingChart.test.tsx` 验证 connector/box 渲染、双锚点编辑、Object Tree 文本编辑、Undo/Redo 与 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README Annotation tools 文档说明 Callout 双锚点和文本框连接行为，新增 `.changeset/callout-annotation-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate callout-annotation-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：100 个测试文件、1375 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `callout-annotation-tool` after implementation and full verification, before creating the next change.
