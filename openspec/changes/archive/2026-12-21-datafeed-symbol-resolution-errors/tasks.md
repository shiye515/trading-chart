# Tasks

## 1. Connection snapshot and retry

- [x] 1.1 在 `useDatafeed.ts` 增加 connectionError 和 retryConnection；`onReady`、`resolveSymbol`、unsupported `baseInterval` failure 均设置错误，成功 setup 清除并继续 history/subscription。在 `useDatafeed.test.tsx` 验证 setup 失败不触发 `getBars`/订阅、重试成功和重试再次失败。

## 2. Accessible chart feedback and docs

- [x] 2.1 在 `TradingChart.tsx` 与 `styles.ts` 显示独立于 history error 的 connection alert 和 `Retry datafeed connection` 按钮；在 `TradingChart.test.tsx` 验证 failure/no synthetic fallback/retry recovery/history request starts；更新 README Datafeed 错误说明并运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate datafeed-symbol-resolution-errors --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1230 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
