# Tasks

## 1. Split geometry

- [x] 1.1 在 `gridResize.ts` 实现 split clamp 和 pointer 坐标映射，并在 `gridResize.test.ts` 覆盖边界、竖线与横线方向。

## 2. Accessible grid separators

- [x] 2.1 在 `TradingChartGrid.tsx` 为双列、双行和四宫格加入 pointer-captured separators、20–80% split state 与方向键调整；在 `TradingChartGrid.test.tsx` 验证 role、ARIA 值、键盘、拖动和 single preset 无 separator。
- [x] 2.2 在 `styles.ts` 为 separator hit area、focus/drag 状态和布局轨道添加样式；在 grid tests 验证四宫格两个轴可独立调整且同列/同行 pane 共用 split。

## 3. Playground acceptance

- [x] 3.1 在 Playground 拖动并键盘调整双列、双行和四宫格分隔线，验证面板尺寸与图表状态保持；截图并恢复默认 DEMO。
  - Playground 已实际拖动双列、双行、四宫格列与行分隔线，并通过方向键调整双行与四宫格两轴；四宫格两列/两行各自同步比例。结束时恢复单图 24×7 DEMO。截图：`resizable-chart-grid-four-panel.png`。

## 4. Documentation and package

- [x] 4.1 更新 README grid resize usage，新增 `.changeset/resizable-chart-grid-panels.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate resizable-chart-grid-panels --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：84 个测试文件、1056 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
