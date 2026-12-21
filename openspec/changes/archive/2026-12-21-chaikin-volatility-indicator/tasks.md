# Tasks

## 1. Chaikin Volatility calculation

- [x] 1.1 在 `indicators/builtins.ts` 实现 Chaikin Volatility；在 `builtins.test.ts` 验证默认值、EMA range、lagged ROC、warm-up、invalid recovery、zero reference 和 overflow。

## 2. Registry, renderer and chart lifecycle

- [x] 2.1 注册 `chaikinVolatility` 并更新 `indicatorRenderer.ts` signed range/zero baseline；在 catalog、pane renderer、picker、root and package tests 验证 41-studies catalog、默认参数和 separate pane。
- [x] 2.2 在 `TradingChart.test.tsx` 验证添加/移除与布局保存恢复，更新 README 和 `.changeset/chaikin-volatility-indicator.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 添加 Chaikin Volatility、调整两个 lengths 并切换周期；保存截图并记录正负变化与零基线。
  - 24x7 DEMO 下使用 Length 5、ROC length 3；5m legend 为 -28.80，切到 1h 后为 15.90，pane 显示零基线。恢复默认 DEMO 并移除该 study。截图：`chaikin-volatility-1h.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate chaikin-volatility-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：77 个测试文件、999 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（6 条既有长文本提示）。Validator 提示归档会遇到已同步的 ADDED requirement；按本任务要求保留 change delta，未归档。`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
