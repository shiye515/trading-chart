# Tasks

## 1. Renko calculation and drawing

- [x] 1.1 在 `seriesStyles.ts` 实现因果 ATR(14) Renko bricks、两箱反转、跨 source 时间的单调时间映射与成交量承接；在 `seriesStyles.test.ts` 覆盖预热、延续、反转、多砖和空区间。
- [x] 1.2 在 `seriesStyles.ts`、`renderer.ts`、`icons.tsx` 与 `StyleMenu` 集成 `renko`；在 `renderer.test.ts` 和 `TradingChart.test.tsx` 验证无影线渲染、可访问菜单、源指标时间对齐和样式切换。

## 2. Public style and documentation

- [x] 2.1 在 `layoutState.test.ts` 与 `tests/package/layout-types.test.ts` 验证保存/恢复 `renko` 和 ESM/CJS `ChartStyle` 类型，并运行 `pnpm build && pnpm test:package`。
- [x] 2.2 更新 README 与 `.changeset/renko-chart-style.md` minor changeset；在现有 Playground 中切换 Renko、检查时间视野/指标并恢复 Candles，保存截图，运行 `pnpm format:check`。
  - Playground 用 24×7 DEMO 切到 Renko，生成 45 个砖块；RSI 值仍为源序列的 34.32。移除指标并切回 Candles 后恢复单图 DEMO。截图：`renko-playground.png`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate renko-chart-style --strict`；同步 component/package delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1120 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
