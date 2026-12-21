# Tasks

## 1. Keltner Channels calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 EMA20/ATR10×2 默认的三线 Keltner；在 `builtins.test.ts` 覆盖 warm-up、band 公式、不同自定义长度、multiplier、无效/gap bars，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 builtin registry、picker/root、`src/index.test.ts` 和 package tests 验证 Keltner id、三个 plots、period defaults 和 overlay 分类，运行相关 tests。

## 2. Price-overlay integration

- [x] 2.1 更新 TradingChart root tests 验证三条 Keltner lines 叠加到价格轴且不占用独立 pane，运行 `pnpm test TradingChart.test.tsx -t "Keltner Channels"`。
- [x] 2.2 更新 root/layout tests 验证调整输入、data update、移除、布局保存恢复，运行对应 tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-ins 表和 Keltner 公式说明，新增 `.changeset/keltner-channels-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Keltner、修改 period/multiplier、切换 interval 并恢复布局；确认 center/upper/lower lines 共用价格轴，截图存入本 change 并记录结果。
  - 使用内存适配器设置 EMA/ATR/multiplier 为 5/3/1.5；5m 的 Upper/EMA/Lower 为 309.87/307.93/305.98，切至 1h 后为 313.66/306.87/300.08。恢复布局后回到 5m 且三项输入均恢复；最后回到默认 DEMO。截图：`keltner-playground.png`、`keltner-hourly.png`、`keltner-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate keltner-channels-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、831 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（4 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
