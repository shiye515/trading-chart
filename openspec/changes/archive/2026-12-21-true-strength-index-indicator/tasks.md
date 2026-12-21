# Tasks

## 1. TSI calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 long/short/signal 默认 25/13/7 的 TSI；在 `builtins.test.ts` 验证公式、各 stage warm-up、flat neutrality、invalid recovery 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `trueStrengthIndex` ID、period defaults、两条 line plots 和 separate pane，运行相关 tests。

## 2. Bounded-pane rendering and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 fixed -100..100 scale、零线和 ±25 guides，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、period 设置、data revision、移除和布局恢复，运行 `pnpm test TradingChart.test.tsx -t "True Strength Index"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表与 TSI 公式说明，新增 `.changeset/true-strength-index-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 TSI、修改三个 periods、切换 interval 并恢复布局；确认 0 和 ±25 guides，截图存入本 change 并记录结果。
  - 使用内存适配器设置 long/short/signal 为 2/2/2；5m TSI/Signal 为 10.13/−3.09，1h 为 −83.41/−73.12。固定 -100..100 和零、±25 guides 由 renderer tests 验证；布局恢复后 interval 回到 5m 且参数为 2/2/2，最后返回默认 DEMO。截图：`tsi-playground.png`、`tsi-hourly.png`、`tsi-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate true-strength-index-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、896 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
