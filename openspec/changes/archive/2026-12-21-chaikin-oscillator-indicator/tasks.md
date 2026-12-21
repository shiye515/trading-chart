# Tasks

## 1. Chaikin Oscillator calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 ADL 的 fast/slow EMA 差（默认 3/10）；在 `builtins.test.ts` 验证 seed、公式、warm-up、invalid recovery 和 fast/slow input 归一化，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 和 package tests，验证 Chaikin id、period inputs、line plot 和 separate pane，运行相关 tests。

## 2. Signed oscillator pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 与 renderer tests，验证 Chaikin value axis 包含零且绘制 zero baseline，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、输入设置、ADL 数据更新、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Chaikin Oscillator"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in 表与 Chaikin 公式说明，新增 `.changeset/chaikin-oscillator-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Chaikin Oscillator、修改 fast/slow lengths、切换周期并恢复布局；确认零基线与曲线，截图存入本 change 并记录结果。
  - 使用内存适配器设置 fast/slow 为 2/5；5m 显示 Chaikin 4.72，1h 显示 821.67。布局恢复后回到 5m 且 lengths 恢复为 2/5；最后返回默认 DEMO。截图：`chaikin-playground.png`、`chaikin-hourly.png`、`chaikin-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate chaikin-oscillator-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、844 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
