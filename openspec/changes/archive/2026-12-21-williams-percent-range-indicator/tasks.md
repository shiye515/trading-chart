# Tasks

## 1. Williams %R calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 period 14 的 Williams %R；在 `builtins.test.ts` 验证 -100/0 端点、平坦窗口 -50、预热、无效 bars 与恢复，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 built-in registry、picker/root、`src/index.test.ts` 和 package tests，验证 Williams %R id、period input 和 separate pane 分类，运行相关 tests。

## 2. Williams %R pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 与 `indicatorRenderer.test.ts`，验证固定 -100..0 轴和 -80/-20 guides，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、参数修改、数据更新、移除和布局恢复，运行 `pnpm test TradingChart.test.tsx -t "Williams %R"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 指标表与 Williams %R 说明，新增 `.changeset/williams-percent-range-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Williams %R、修改 period、切换周期并恢复布局；确认 -100..0 轴和 -80/-20 guides，截图存入本 change 并记录结果。
  - 使用内存适配器将 period 设为 5；5m 的 Williams %R 为 -86.02，切换到 1h 后为 -77.37。恢复布局后回到 5m 且 period=5；副图固定 -100..0 与 -80/-20 guides 由 renderer tests 覆盖。最后回到默认 DEMO。截图：`williams-r-playground.png`、`williams-r-hourly.png`、`williams-r-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate williams-percent-range-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、835 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
