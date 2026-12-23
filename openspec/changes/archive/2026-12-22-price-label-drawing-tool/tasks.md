# Tasks

## 1. Price Label geometry and formatting

- [x] 1.1 在 `drawings/priceLabel.ts` 实现单锚点到标签框/point marker/connector 的屏幕几何，支持左右翻转与绘图区内垂直约束；在 `priceLabel.test.ts` 验证边缘放置、连线端点和无效坐标。
- [x] 1.2 在 `renderer.ts` 将现有主价格轴 formatter 通过 `DrawingRenderInput` 传给绘图层；在 `renderer.test.ts` 验证 Price Label 与主价格轴在 regular、percent、显式 precision 和 symbol precision 下显示一致。

## 2. Price Label drawing integration

- [x] 2.1 在 `drawings/types.ts`、`icons.tsx`、`DrawingToolMenu.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts`、`drawings/hitTest.ts` 和 `TradingChart.tsx` 接入单锚点 `priceLabel`；在菜单/search/layout、renderer/hit-test 和 `TradingChart.test.tsx` 验证单击创建、不打开文本框、精度/价格轴变化、移动/锚点编辑、Undo/Redo 与 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README Annotation tools 文档说明 Price Label 自动显示价格及单击放置行为，新增 `.changeset/price-label-drawing-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate price-label-drawing-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：101 个测试文件、1389 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `price-label-drawing-tool` after implementation and full verification, before creating the next change.
