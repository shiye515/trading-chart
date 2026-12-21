# Tasks

## 1. Donchian Channels calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 length 20 的 upper/middle/lower Donchian Channels；在 `builtins.test.ts` 覆盖精确公式、warm-up、custom length、invalid recovery 和极值数值稳定，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 built-in registry、picker/root、`src/index.test.ts` 与 package tests，验证 Donchian id、三个 line plots、默认 length 和 overlay 分类，运行相关 tests。

## 2. Price-overlay integration

- [x] 2.1 更新 `TradingChart.test.tsx` 验证三条 Donchian 线与价格轴对齐且不产生独立 pane，运行 `pnpm test TradingChart.test.tsx -t "Donchian Channels"`。
- [x] 2.2 验证 length 设置、bar 修订、移除与布局恢复，运行对应 root/layout tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in 表与 Donchian 说明，新增 `.changeset/donchian-channels-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Donchian Channels、修改 length、切换周期并恢复布局；确认上/中/下轨共用价格轴，截图存入本 change 并记录结果。
  - 使用内存适配器设置 length=5；5m Upper/Midpoint/Lower 为 309.64/308.54/307.45，1h 为 311.11/307.87/304.63。恢复布局后回到 5m 且 length=5；最后回到默认 DEMO。截图：`donchian-playground.png`、`donchian-hourly.png`、`donchian-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate donchian-channels-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、851 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
