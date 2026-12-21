# Tasks

## 1. AO calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 AO defaults Fast/Slow 5/34；在 `builtins.test.ts` 验证 median-price formula、fast/slow warm-up、invalid OHLC recovery、flat output、period order and overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `awesomeOscillator` ID、Fast/Slow inputs、histogram plot 和 separate pane，运行相关 tests。

## 2. Zero-centered histogram and lifecycle

- [x] 2.1 更新 renderer tests，验证 AO histograms retain positive/negative values around zero，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、Fast/Slow inputs、data revision、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Awesome Oscillator"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in table and AO formula note, add `.changeset/awesome-oscillator-indicator.md` minor changeset, then run `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 AO、修改 Fast/Slow、切换 interval 并恢复 layout；确认零基线 histogram，截图存入本 change 并记录结果。
  - 使用内存适配器设置 Fast/Slow=2/5；5m AO 为 −0.3915，1h 为 −2.63。零线及正负 histogram renderer tests 验证通过；布局恢复回到 5m 且输入=2/5，最后返回默认 DEMO。截图：`ao-playground.png`、`ao-hourly.png`、`ao-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate awesome-oscillator-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、939 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
