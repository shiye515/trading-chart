# Tasks

## 1. CMO calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 period 14 的 CMO；在 `builtins.test.ts` 验证公式、first-change alignment、flat neutral、invalid recovery、bounds 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `chandeMomentumOscillator` ID、默认 Length 和 single-line separate pane，运行相关 tests。

## 2. Bounded signed pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证固定 -100..100 scale、0/±50 guides，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、length 修改、data revision、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Chande Momentum Oscillator"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in 表及 CMO 说明，新增 `.changeset/chande-momentum-oscillator-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 CMO、修改 length、切换 interval 并恢复 layout；验证固定 signed axis 和 ±50 guides，截图存入本 change 并记录结果。
  - 使用内存适配器设置 Length=5；5m CMO 为 −99.37，1h 为 −94.56。固定 −100..100 和 ±50/零线由 renderer tests 验证；布局恢复后回到 5m 且 Length=5，最后返回默认 DEMO。截图：`cmo-playground.png`、`cmo-hourly.png`、`cmo-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate chande-momentum-oscillator-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、905 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
