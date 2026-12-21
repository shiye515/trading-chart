# Tasks

## 1. KAMA calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 KAMA defaults ER/Fast/Slow 10/2/30；在 `builtins.test.ts` 验证 SMA seed、ER/SC formula、flat volatility、fast≥slow、invalid recovery 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `kaufmanAdaptiveMovingAverage` inputs 和 overlay plot，运行相关 tests。

## 2. Price overlay and lifecycle

- [x] 2.1 更新 overlay rendering tests，验证 KAMA 使用 main price scale 且没有新 pane，运行 renderer/root tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、Length/Fast/Slow 设置、数据更新、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Kaufman's Adaptive Moving Average"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in table and KAMA explanation, add `.changeset/kaufman-adaptive-moving-average.md` minor changeset, then run `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 KAMA、修改三个 inputs、切换 interval 并恢复 layout；确认线条 overlay 于 candle pane，截图存入本 change 并记录结果。
  - 使用内存适配器设置 ER/Fast/Slow=3/1/4；5m KAMA 为 297.70，1h 为 297.61。KAMA 线叠加于 candle pane；布局恢复后回到 5m 且 inputs=3/1/4，最后返回默认 DEMO。截图：`kama-playground.png`、`kama-hourly.png`、`kama-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate kaufman-adaptive-moving-average --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、924 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
