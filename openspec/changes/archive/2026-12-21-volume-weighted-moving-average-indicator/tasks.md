# Tasks

## 1. VWMA calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 length 20 的 VWMA；在 `builtins.test.ts` 验证 weighted-average 公式、warm-up、custom length、invalid/zero-volume gaps 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `vwma` id、period input、line plot 和 overlay 分类，运行相关 tests。

## 2. Price-overlay lifecycle

- [x] 2.1 更新 `TradingChart.test.tsx` 验证 VWMA overlay、length 修改、volume/data 更新、移除与 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Volume Weighted Moving Average"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-ins 表和 VWMA 说明，新增 `.changeset/volume-weighted-moving-average-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 VWMA、修改 length、切换 interval 并恢复布局；确认单线与价格共用轴，截图存入本 change 并记录结果。
  - 使用内存适配器设置 length=5；5m VWMA 为 305.09，1h 为 307.18。图例只有一条 VWMA 线，布局恢复后周期回到 5m 且 length=5；最后返回默认 DEMO。截图：`vwma-playground.png`、`vwma-hourly.png`、`vwma-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate volume-weighted-moving-average-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、861 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build、publint 与 package type checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
