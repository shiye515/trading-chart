# Tasks

## 1. Parabolic SAR calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 overlay SAR，step/max 默认 0.02/0.2；在 `builtins.test.ts` 验证初始化、加速因子、双 bar 限制、趋势反转、无效数据重启和参数归一化，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 builtin registry、picker/root、`src/index.test.ts` 和 package tests，验证 SAR overlay、两项 decimal inputs 与 id，运行相关 tests。

## 2. Price-overlay integration

- [x] 2.1 更新 root/renderer tests 验证 SAR price overlay 与价格图层对齐、无效 gaps 不绘制无穷值，运行 `pnpm test TradingChart.test.tsx -t "Parabolic SAR"`。
- [x] 2.2 更新 root/layout tests 验证 SAR inputs 修改、price data 更新、移除和布局保存恢复，运行相应 tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in indicators 表和 SAR 说明，新增 `.changeset/parabolic-sar-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 SAR、调整 step/max、验证 overlay、反转和布局恢复，截图存入本 change 并记录结果。
  - 用内存适配器设置 step/max 为 0.05/0.25；5m 显示 SAR 309.34，切换到 1h 后显示 304.24。保存布局、移除后恢复，5m interval 与两个输入均恢复；最后回到默认 DEMO。截图：`sar-playground.png`、`sar-hourly.png`、`sar-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate parabolic-sar-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、828 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
