# Tasks

## 1. ATR calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 新增 ATR helper/definition，默认 period 14、TR 首 bar 使用 high-low、首个 ATR 用完整 14 个 TR 均值，之后 Wilder 平滑；`builtins.test.ts` 覆盖 gap true range、seed、recurrence、无效数据恢复和自定义 period，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 builtin registry、picker/root、`src/index.test.ts` 和 package expectations 验证 ATR 默认 input、separate pane 和 id，运行相关 tests。

## 2. Pane and lifecycle

- [x] 2.1 更新 `indicators/layout.test.ts` 与 renderer tests 验证 ATR separate line pane、非负轴和独立堆叠，运行对应 tests。
- [x] 2.2 更新 root tests 覆盖 ATR picker/settings、预热输出、数据更新、移除和布局保存恢复，运行 `pnpm test TradingChart.test.tsx -t "Average True Range"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表和 ATR 说明，新增 `.changeset/average-true-range-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 ATR、修改 period，验证 TR gap、Wilder 平滑、单独 pane、周期切换和布局恢复；截图存入本 change 并记录结果。
  - 用内存适配器添加 ATR 并设 period 7；5m 显示 ATR 2.16，切至 1h 后显示 4.24。保存布局、移除 ATR 后恢复布局，period 7 与 ATR 副图均恢复；最后回到默认 DEMO。截图：`atr-playground.png`、`atr-hourly.png`、`atr-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate average-true-range-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：75 个测试文件、802 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build、package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（3 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 需首次 push 后验证。
