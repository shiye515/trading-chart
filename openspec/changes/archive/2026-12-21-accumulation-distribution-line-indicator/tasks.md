# Tasks

## 1. ADL calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 no-input ADL；在 `builtins.test.ts` 验证 multiplier、累计值、flat range、invalid recovery 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 和 package tests，验证 ADL id、line plot、无输入与 separate pane，运行相关 tests。

## 2. ADL pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 ADL 轴包含零并绘制 zero baseline，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、数据更新、移除和布局恢复，运行 `pnpm test TradingChart.test.tsx -t "Accumulation/Distribution"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in indicators 表与 ADL 说明，新增 `.changeset/accumulation-distribution-line-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 ADL、切换周期、保存移除并恢复布局；确认独立 pane 和 zero baseline，截图存入本 change 并记录结果。
  - 使用内存适配器添加 ADL；5m 的累计值为 140732.57，切换到 1h 后为 -498403.80。移除后恢复布局，ADL 副图重新出现且 interval 回到 5m；最后返回默认 DEMO。zero baseline 由 renderer tests 验证。截图：`adl-playground.png`、`adl-hourly.png`、`adl-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate accumulation-distribution-line-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、837 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
