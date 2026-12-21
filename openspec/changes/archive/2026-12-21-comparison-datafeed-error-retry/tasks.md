# Tasks

## 1. Comparison session and legend errors

- [x] 1.1 在 `ComparisonSnapshot` 暴露 session 的 `retryConnection` 与 `retryHistory` actions；在 `useDatafeed.test.tsx` 验证 connection retry 只重新连接目标 symbol，history retry 只重取失败 page、不重新订阅。
- [x] 1.2 在 `ComparisonLegend.tsx` 传递并显示 connection/history error 与对应 Retry；在 `ComparisonLegend.test.tsx` 验证错误类别、可访问按钮、retry 成功清除提示并保留已有涨跌幅。

## 2. Chart wiring and documentation

- [x] 2.1 在 `TradingChart.tsx` 将每个 comparison 的错误和 retry action 传给 legend；在 `TradingChart.test.tsx` 验证解析失败可恢复、历史失败只重试历史请求，其他比较项和主图保持不变。
- [x] 2.2 更新 README Compare symbols 的 resolution/history error recovery 说明，新增 `.changeset/comparison-datafeed-error-retry.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate comparison-datafeed-error-retry --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1240 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长 requirement 提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
