# Tasks

## 1. Drawing style model and rendering

- [x] 1.1 在 `drawings/types.ts` 和 `layoutState.ts` 增加可选 `lineStyle` 字段并将缺失值归一为 Solid；在 `layoutState.test.ts` 验证旧布局兼容、三种合法值往返和未知值拒绝。
- [x] 1.2 在 `drawings/renderer.ts` 为受支持的线类绘图应用统一 Solid/Dashed/Dotted dash mapping；在 `drawings/renderer.test.ts` 验证各模式、多路径 Double Curve 和非线类既有虚线行为。

## 2. Style editor integration

- [x] 2.1 在 `ui/LineDrawingStyleEditor.tsx` 添加 Line pattern 选择框；在 `LineDrawingStyleEditor.test.tsx` 验证 Solid 默认值、三种选项、Save 和 Cancel。
- [x] 2.2 在 `ui/ObjectTreeDialog.tsx` 传入当前 lineStyle 并保存完整三字段样式；在 `ObjectTreeDialog.test.tsx` 验证选项与保存回调中的 pattern 值。

## 3. Drawing state and history

- [x] 3.1 在 `TradingChart.tsx` 为新线绘图设置 Solid，并让样式更新保留/写入 pattern；在 `TradingChart.test.tsx` 验证三种绘制模式、Undo/Redo、旧布局 Solid 默认和新布局 pattern restore。

## 4. Documentation and release note

- [x] 4.1 在 README Drawings 文档说明 Solid/Dashed/Dotted 线型，新增 `.changeset/line-drawing-patterns.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate line-drawing-patterns --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1457 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `line-drawing-patterns` after implementation and full verification, before creating the next change.
