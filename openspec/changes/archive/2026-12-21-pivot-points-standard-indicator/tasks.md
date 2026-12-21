# Tasks

## 1. Pivot calculation and overlay

- [x] 1.1 在 `indicators/builtins.ts` 实现 exchange-local previous-day OHLC 汇总及 P/R1–R3/S1–S3 公式；在 `builtins.test.ts` 验证公式、日边界/timezone、first-day warm-up、invalid HLC 和 overflow。
- [x] 1.2 注册 `pivotPointsStandard` 为无输入 overlay study；更新 `indicatorRenderer`/catalog tests，并在 registry、renderer 和 picker tests 验证七条线共用主图 price scale。

## 2. Chart lifecycle and documentation

- [x] 2.1 在 `TradingChart.test.tsx` 验证添加 overlay 并通过布局保存/恢复；更新 README 与 `.changeset/pivot-points-standard-indicator.md` minor changeset，运行 `pnpm format:check` 和 `pnpm test:package`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 添加 Pivot Points Standard，验证当天七级线和区间切换后对齐，保存截图。
  - Exchange session feed 的 5m 与 1h 下均显示七级 overlay，时区为 America/New_York，布局恢复后仍在 1h 并保留 Pivot Points。最后回到默认 24x7 DEMO。截图：`pivot-points-5m.png`、`pivot-points-1h.png`、`pivot-points-restored.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate pivot-points-standard-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：76 个测试文件、989 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
