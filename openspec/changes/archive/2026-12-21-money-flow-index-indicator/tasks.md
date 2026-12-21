# Tasks

## 1. MFI calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 period14 MFI，按 Typical Price 方向分类 `abs(TP*volume)`；在 `builtins.test.ts` 覆盖 mixed/up/down flows、首个有效 bar、flat flow=50、无效 volume/OHLC 重置及自定义 period，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 builtin registry、picker/root、`src/index.test.ts` 和 package tests 验证 MFI default period、0–100 pane 与 id，运行相关 tests。

## 2. Oscillator pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和测试，给 MFI 使用 0–100 axis 与 20/80 guides，并测试两条 guide strokes，运行 `pnpm test indicators/indicatorRenderer.test.ts`。
- [x] 2.2 更新 layout/root tests 验证 MFI 添加、period 设置、volume update、移除和布局恢复，运行 `pnpm test TradingChart.test.tsx -t "Money Flow Index"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表和 MFI 说明，新增 `.changeset/money-flow-index-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 MFI、修改 period、切换 interval 并恢复布局；确认 20/80 guides、计算值和 settings，截图存入本 change 并记录结果。
  - 使用内存适配器设置 period 7；5m 显示 MFI 67.83，切到 1h 后显示 69.15。恢复保存布局后 interval 回到 5m，period 7 和 MFI 副图均恢复；最后回到默认 DEMO。截图：`mfi-playground.png`、`mfi-hourly.png`、`mfi-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate money-flow-index-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、819 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
