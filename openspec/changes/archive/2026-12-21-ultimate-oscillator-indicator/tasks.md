# Tasks

## 1. Ultimate Oscillator calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 UO 默认 periods 7/14/28 和固定权重 4/2/1；在 `builtins.test.ts` 验证多周期公式、first-bar 初始化、warm-up、flat denominator、invalid reset 和 numeric safety，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 和 package tests，验证 `ultimateOscillator` id、三项 period inputs、单条 line 和 separate pane，运行相关 tests。

## 2. Bounded-pane rendering and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证 fixed 0–100 scale 和 30/70 guides，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、period 设置、data revision、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Ultimate Oscillator"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表及 UO 公式说明，新增 `.changeset/ultimate-oscillator-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 UO、修改 periods、切换 interval 并恢复 layout；确认 0–100 和 30/70 guides，截图存入本 change 并记录结果。
  - 使用内存适配器设置 periods=2/3/5；5m UO 为 32.13，1h 为 22.29。固定 0–100 以及 30/70 由 renderer tests 验证；布局恢复后回到 5m 且 periods=2/3/5，最后返回默认 DEMO。截图：`uo-playground.png`、`uo-hourly.png`、`uo-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate ultimate-oscillator-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、900 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
