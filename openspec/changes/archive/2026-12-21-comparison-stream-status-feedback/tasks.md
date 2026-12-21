# Tasks

## 1. Comparison session 与图例状态

- [x] 1.1 在 `useComparisonDatafeeds` 返回每个 symbol 的 `streamStatus` 与 `retryStream` action；在 `useDatafeed.test.tsx` 验证 action 只作用于对应 session，并复用既有 stale-generation guard。
- [x] 1.2 在 `ComparisonLegend.tsx` 为 item 增加 stream status/Retry 入口；在 `ComparisonLegend.test.tsx` 验证断流提示显示、Retry 按钮有无障碍名称、connected 后提示清除且百分比值保留。

## 2. 图表接线与文档

- [x] 2.1 在 `TradingChart.tsx` 将各 comparison session 状态和 retry action 传给 legend；在 `TradingChart.test.tsx` 验证只重试目标比较品种、不重取历史、不改变其他比较和主图数据。
- [x] 2.2 更新 README Compare symbols 的 stream status/retry 说明，新增 `.changeset/comparison-stream-status-feedback.md` minor changeset；运行 `pnpm format:check`。

## 3. 集成验证

- [x] 3.1 运行 `pnpm check` 与 `openspec validate comparison-stream-status-feedback --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1236 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长 requirement 提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
