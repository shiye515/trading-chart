# Tasks

## 1. PVT calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现无 inputs 的 PVT；在 `builtins.test.ts` 验证初始零、百分比公式、invalid/zero-reference gaps、恢复、零成交量和 overflow reset，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 和 package tests，验证 `priceVolumeTrend` id、无 inputs、line plot 和 separate pane，运行相关 tests。

## 2. Signed-pane lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 PVT signed scale 包含零基线，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、数据更新、移除与 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Price Volume Trend"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表与 PVT 公式说明，新增 `.changeset/price-volume-trend-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 PVT、切换 interval 并恢复布局；确认正负累计线及零线，截图存入本 change 并记录结果。
  - 使用内存适配器验证；5m PVT 为 -49.66，1h 为 1716.04，确认数据显示负值和正值。布局恢复后回到 5m；最后返回默认 DEMO。截图：`pvt-playground.png`、`pvt-hourly.png`、`pvt-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate price-volume-trend-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、885 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
