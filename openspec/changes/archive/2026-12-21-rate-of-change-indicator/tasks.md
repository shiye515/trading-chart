# Tasks

## 1. ROC calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 新增 period 12 的 ROC definition，计算当前收盘价相对 period 根前的百分比变化；在 `builtins.test.ts` 覆盖 warm-up、正/负变化、零当前价、零 reference close、无效 pair 与自定义 period，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 builtin registry、picker/root、`src/index.test.ts` 与 package tests 验证 ROC defaults、separate pane 和 id，运行相关 tests。

## 2. Zero baseline and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，确保 ROC 轴包含 0 并显示零基线，正负值不被裁剪，运行 `pnpm test indicators/indicatorRenderer.test.ts`。
- [x] 2.2 更新 layout/root tests 验证 picker/settings、周期更新、移除和布局保存恢复，运行 `pnpm test TradingChart.test.tsx -t "Rate of Change"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 指标表和 ROC 公式说明，新增 `.changeset/rate-of-change-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 ROC、修改 period、切换到其它周期并恢复保存布局；确认零线和 ROC 输出，截图存入本 change 并记录结果。
  - 使用内存适配器设置 period 6；5m 显示 ROC 0.32，切换到 1h 后显示 2.93。保存布局、移除后恢复，interval 和 period 6 均恢复；最后回到默认 DEMO。截图：`roc-playground.png`、`roc-hourly.png`、`roc-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate rate-of-change-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、814 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
