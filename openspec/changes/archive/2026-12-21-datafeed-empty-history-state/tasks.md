# Tasks

## 1. Valid empty history and snapshot state

- [x] 1.1 在 `useDatafeed.ts` 接受仅 `bars: []` 且 `noData=true` 的 terminal page，加入 `historyEmpty` snapshot；空页 `noData=false` 保持 invalid/error。更新 `datafeed.ts` 方法注释，并在 `useDatafeed.test.tsx` 验证初始空历史、无效空页、partial-history 空末页和 live push 清除状态。

## 2. Accessible empty-history feedback

- [x] 2.1 在 `TradingChart.tsx`/`styles.ts` 为无 bars 的 valid empty history 显示 `No chart history is available.` 状态（无 Retry），在 `TradingChart.test.tsx` 验证状态出现、live bar 到达后消失且既有 retryable error 行为不变；更新 README Datafeed 说明并运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate datafeed-empty-history-state --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1227 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
