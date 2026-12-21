# Tasks

## 1. HMA calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 WMA windows 和 length 9 HMA stages；在 `builtins.test.ts` 验证 WMA weighting、rounding、公式、warm-up、invalid recovery 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 和 package tests，验证 `hullMovingAverage` ID、Length input 和 overlay 分类，运行相关 tests。

## 2. Overlay lifecycle

- [x] 2.1 更新 `TradingChart.test.tsx` 验证 HMA 叠加线、length 修改、数据修订、移除和布局恢复，运行 `pnpm test TradingChart.test.tsx -t "Hull Moving Average"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in 表和 HMA 公式说明，新增 `.changeset/hull-moving-average-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 HMA、修改 length、切换 interval 并恢复布局；确认单线共用价格轴，截图存入本 change 并记录结果。
  - 使用内存适配器设置 length=4；5m HMA 为 302.36，1h 为 302.81。恢复布局后 interval 回到 5m 且 length=4；最后回到默认 DEMO。截图：`hma-playground.png`、`hma-hourly.png`、`hma-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate hull-moving-average-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、874 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
