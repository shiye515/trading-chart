# Tasks

## 1. Stochastic RSI calculation

- [x] 1.1 在 `indicators/builtins.ts` 实现 Stoch RSI 计算；在 `builtins.test.ts` 验证默认值、公式/warm-up、平坦 RSI、invalid close recovery 和数值安全，运行 built-in tests。

## 2. Registry, renderer and chart lifecycle

- [x] 2.1 注册 `stochasticRsi` 并更新 `indicatorRenderer.ts` 固定 0–100 和20/80 guides；在 registry、renderer、picker、root/source/package tests 验证 id、defaults、pane 和 guides，运行相关 tests。
- [x] 2.2 在 `TradingChart.test.tsx` 验证添加/设置/移除与 layout restore，并更新 `README.md` 和 `.changeset/stochastic-rsi-indicator.md` minor changeset，运行 focused tests 与 `pnpm format:check`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 添加 Stochastic RSI、修改 RSI/Stochastic lengths 与 K/D smoothing，切换 interval 并恢复布局；截图存入本 change 并记录结果。
  - 5m/1h DEMO 均显示独立 Stochastic RSI pane；长度改为 2/2、K/D 平滑设为 1/1 后，1h 为 0/0，布局恢复到5m后仍为100/100且四项参数保留。最后回到默认 24x7 DEMO。截图：`stoch-rsi-5m-confirmed.png`、`stoch-rsi-1h-confirmed.png`、`stoch-rsi-restored-confirmed.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate stochastic-rsi-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、969 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
