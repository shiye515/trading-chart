# Tasks

## 1. CMF calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 period 20 的 CMF；在 `builtins.test.ts` 验证 rolling ratio、warm-up、flat range、invalid recovery、zero volume 与 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `chaikinMoneyFlow` id、default input、line output 和 separate pane，运行相关 tests。

## 2. Signed-pane rendering and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 signed scale 包含零基线；运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、period 设置、数据修订、移除与 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Chaikin Money Flow"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 指标表和 CMF 公式说明，新增 `.changeset/chaikin-money-flow-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Chaikin Money Flow、修改 period、切换 interval 并恢复布局；确认 signed pane 与零线，截图存入本 change 并记录结果。
  - 使用内存适配器设置 period=5；5m CMF 为 -0.03230，1h 为 0.2478，验证出现负值和正值。恢复布局后 interval 回到 5m 且 period=5；最后返回默认 DEMO。零基线由 renderer tests 验证。截图：`cmf-playground.png`、`cmf-hourly.png`、`cmf-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate chaikin-money-flow-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、865 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
