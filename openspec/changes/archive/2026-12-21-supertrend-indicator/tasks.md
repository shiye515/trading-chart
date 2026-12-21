# Tasks

## 1. Supertrend calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 Supertrend 默认 ATR length 10、multiplier 3；在 `builtins.test.ts` 验证 ATR warm-up、初始方向、band trailing、close-cross reversal、invalid reset 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 built-in registry、picker/root、`src/index.test.ts` 和 package tests，验证 Supertrend ID、两项默认 inputs、line output 与 overlay 分类，运行相关 tests。

## 2. Price-overlay integration

- [x] 2.1 更新 `TradingChart.test.tsx` 验证 active Supertrend band 与 candle 共用价格轴、不占用副图，运行 `pnpm test TradingChart.test.tsx -t "Supertrend"`。
- [x] 2.2 验证 ATR length/multiplier 设置、数据修订、移除和布局恢复，运行相应 root/layout tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in 表和 Supertrend 行为说明，新增 `.changeset/supertrend-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Supertrend、调整 ATR length/multiplier、切换周期并恢复布局；确认有效趋势线出现在价格 pane，截图存入本 change 并记录结果。
  - 使用内存适配器设置 ATR length/multiplier 为 5/2；5m active band 为 306.11，1h 为 300.51。恢复布局后回到 5m 且两项设置恢复；最后回到默认 DEMO。截图：`supertrend-playground.png`、`supertrend-hourly.png`、`supertrend-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate supertrend-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、854 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
