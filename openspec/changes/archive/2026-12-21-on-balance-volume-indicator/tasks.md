# Tasks

## 1. OBV calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 no-input OBV，覆盖初始化 0、上涨加量、下跌减量、平收保持、无效 close/volume 及恢复；在 `builtins.test.ts` 验证，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 built-in registry、picker/root、`src/index.test.ts` 和 package tests 验证 OBV id、line plot 与 separate pane，运行相关 tests。

## 2. OBV pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts`、renderer/layout tests，确保 OBV 轴包含零、显示 baseline 且堆叠于独立 pane，运行对应 tests。
- [x] 2.2 更新 root tests 覆盖 OBV 添加、数据更新、移除和布局保存恢复，运行 `pnpm test TradingChart.test.tsx -t "On-Balance Volume"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表和 OBV 说明，新增 `.changeset/on-balance-volume-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 OBV，切换周期并验证零线和累计值；保存、移除、恢复布局后确认 OBV 仍存在，截图存入本 change 并记录结果。
  - 使用内存适配器添加 OBV；5m 显示累计值 233728，1h 后显示 588773。移除 OBV 后恢复布局，interval 回到 5m 且 OBV 副图重新出现；最后回到默认 DEMO。截图：`obv-playground.png`、`obv-hourly.png`、`obv-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate on-balance-volume-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、824 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
