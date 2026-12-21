# Tasks

## 1. TRIX calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 TRIX triple EMA 18 与 signal 9；在 `builtins.test.ts` 验证公式、staged warm-up、custom periods、zero reference、invalid recovery 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `trix` id、默认 inputs、两条线与 separate pane，运行相关 tests。

## 2. Signed-pane rendering and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 TRIX signed scale 包含零基线并保留超阈值值，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、period 设置、数据更新、移除与布局恢复，运行 `pnpm test TradingChart.test.tsx -t "TRIX"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表和 TRIX 说明，新增 `.changeset/trix-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 TRIX、调整两个 period、切换 interval 并恢复布局；确认 signed pane 两条线和零基线，截图存入本 change 并记录结果。
  - 使用内存适配器设置 EMA/signal periods=3/2；5m TRIX/Signal 为 −0.1092/−0.1121，1h 为 −0.5399/−0.4479。两条线和零线由 renderer test 验证；布局恢复后回到 5m 且 periods=3/2，最后返回默认 DEMO。截图：`trix-playground.png`、`trix-hourly.png`、`trix-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate trix-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、910 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
