# Tasks

## 1. Gann Box grid geometry and drawing integration

- [x] 1.1 在 `drawings/gannBox.ts` 实现两角点八等分网格；在 `gannBox.test.ts` 验证九个 ratio、反向角点、线性/对数价格插值、源 bar-index 时间分区和退化范围。
- [x] 1.2 在 `DrawingToolMenu.tsx`、`icons.tsx`、`drawings/types.ts`、`layoutState.ts`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 `gannBox`；在菜单、Quick Search、layout、renderer/hit-test 和 `TradingChart.test.tsx` 验证两点预览/取消、网格标签、反向角点、编辑、离屏裁剪及布局恢复。

## 2. Documentation and package release note

- [x] 2.1 在 README 绘图工具文档说明 Gann Box 双角点和默认 price/time partitions，新增 `.changeset/gann-box-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check`、`openspec validate gann-box-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 重跑通过：94 个测试文件、1305 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。首次 full run 有一个 touch long-press menu timing failure，隔离复测通过，完整重跑通过。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `gann-box-tool` after implementation and full verification, before creating the next change.
