# Tasks

## 1. Force Index calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 EMA length 13 的 Elder's Force Index；在 `builtins.test.ts` 验证 close change × volume、SMA seed、warm-up、invalid reset/recovery 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 built-in registry、picker/root、`src/index.test.ts` 和 package tests，验证 Force Index id、默认 period、line plot 与 separate pane，运行相关 tests。

## 2. Signed pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 Force Index 轴包含零并绘制 zero baseline，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、length 修改、data update、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Force Index"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 指标表与 Force Index 公式说明，新增 `.changeset/elder-force-index-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Force Index、修改 length、切换周期并恢复布局；确认 signed pane 与零基线，截图存入本 change 并记录结果。
  - 使用内存适配器设置 length=5；5m Force Index 为 -311.28，1h 为 18094.34。恢复布局后回到 5m 且 length=5；最后返回默认 DEMO。截图：`force-index-playground.png`、`force-index-hourly.png`、`force-index-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate elder-force-index-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、848 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
