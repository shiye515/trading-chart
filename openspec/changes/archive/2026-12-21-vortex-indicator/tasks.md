# Tasks

## 1. Vortex calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 default period 14 的 Vortex；在 `builtins.test.ts` 验证 +VM/−VM/TR formulas、first-bar warm-up、invalid reset、zero denominator 和 numeric safety，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 和 package tests，验证 `vortex` ID、length input、two plots 和 separate pane，运行相关 tests。

## 2. Reference pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 autoscale 包含 0/1、1.0 guide 且保留 >1 值，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、Length 修改、data revision、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Vortex Indicator"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in table and Vortex explanation, add `.changeset/vortex-indicator.md` minor changeset, then run `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Vortex、修改 Length、切换 interval 并恢复 layout；确认两条线和1.0 guide，截图存入本 change 并记录结果。
  - 使用内存适配器设置 Length=3；5m +VI/−VI 为 1.24/1.04，1h 为 0.7806/1.64，确认超 1 值可见。1.0 guide 由 renderer test 验证；布局恢复后回到 5m 且 Length=3，最后返回默认 DEMO。截图：`vortex-playground.png`、`vortex-hourly.png`、`vortex-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate vortex-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、929 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
