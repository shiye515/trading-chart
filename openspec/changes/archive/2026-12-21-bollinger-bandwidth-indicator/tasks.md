# Tasks

## 1. Bandwidth calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 Bandwidth, default length/deviation 20/2; 在 `builtins.test.ts` 验证 formula, warm-up, flat bands, zero middle, invalid windows and overflow, 运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `bollingerBandwidth` ID、inputs、single line 和 separate pane，运行相关 tests。

## 2. Zero-baseline pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证零线及正/负 Bandwidth autoscale，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、Length/Deviation 设置、data revision、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Bollinger Bandwidth"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in table and formula note, add `.changeset/bollinger-bandwidth-indicator.md` minor changeset, then run `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Bandwidth、修改 Length/Deviation、切换 interval 并恢复 layout；确认零基线和带宽线，截图存入本 change 并记录结果。
  - 使用内存适配器设置 Length=5、Deviation=0.5；5m Bandwidth 为 0.1041%，1h 为 1.11%。renderer tests 验证零基线；布局恢复后回到 5m，参数为 5/0.5，最后返回默认 DEMO。截图：`bandwidth-playground.png`、`bandwidth-hourly.png`、`bandwidth-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate bollinger-bandwidth-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、920 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
