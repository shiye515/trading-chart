# Tasks

## 1. PPO calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 PPO fast/slow/signal 默认 12/26/9；在 `builtins.test.ts` 验证百分比公式、各自 warm-up、period ordering、zero slow EMA、invalid recovery、signal/histogram alignment 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `ppo` id、默认 inputs、2 条线加 histogram 和 separate pane，运行相关 tests。

## 2. Signed-pane rendering and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 与 renderer tests，验证 signed scale 包含零基线且 PPO 不被固定 bounds 截断，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、参数设置、数据修订、移除和布局恢复，运行 `pnpm test TradingChart.test.tsx -t "Percentage Price Oscillator"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in 表和 PPO 公式说明，新增 `.changeset/percentage-price-oscillator-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 PPO、调整 fast/slow/signal、切换 interval 并恢复布局；确认零线、正负值和 histogram，截图存入本 change 并记录结果。
  - 使用内存适配器设置 2/5/2；5m PPO/Signal/Histogram 为 -0.2211/-0.2200/-0.001108，1h 为 -0.04737/-0.03964/-0.007728。signed axis 与零线由 renderer tests 验证，公式测试覆盖正向 PPO；恢复布局后回到 5m 且参数为 2/5/2，页面最后返回默认 DEMO。截图：`ppo-playground.png`、`ppo-hourly.png`、`ppo-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate percentage-price-oscillator-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、870 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
