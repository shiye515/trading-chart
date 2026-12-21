# Tasks

## 1. Datafeed history error state and retry

- [x] 1.1 在 `useDatafeed.ts` 的 Snapshot 增加 history error state；`getBars` rejection 和 invalid page 均记录错误并停止自动分页；在 `useDatafeed.test.tsx` 验证初始/后续页失败会保留合法 bars、不无限重试。
- [x] 1.2 在 `useDatafeed.ts` 暴露手动 retry action，重试当前失败历史窗口并在成功页返回后清除错误；在 `useDatafeed.test.tsx` 验证 retry 成功合并去重和 retry 再失败时 error 可重现。

## 2. Accessible chart feedback

- [x] 2.1 在 `TradingChart.tsx` 与 `styles.ts` 显示非模态 history error/status 和 `Retry history load` 按钮；在 `TradingChart.test.tsx` 验证无 bars 错误、partial history 保留、retry 恢复及不使用 synthetic fallback。

## 3. Documentation

- [x] 3.1 更新 README Datafeed 错误处理说明并运行 `pnpm format:check`，说明错误状态与手动 retry 行为。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate datafeed-history-error-feedback --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1218 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
