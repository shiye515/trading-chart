# Tasks

## 1. Extended schedule filtering

- [x] 1.1 在 `useDatafeed.ts` 按 Regular/Extended schedule 过滤 source minutes；在 `useDatafeed.test.tsx` 验证 schedule 边界、交易时区、缺失/无效/24x7 fallback、aggregation 和模式切换不新增请求/订阅。
- [x] 1.2 更新 `TradingChart.test.tsx` 验证 session selector 的 Regular/Extended 过滤与已载入数据重算，并运行 focused session tests。

## 2. Documentation

- [x] 2.1 更新 README 中 `extendedSession` 语义，新增 `.changeset/extended-session-filtering.md` patch changeset，并运行 `pnpm format:check`。

## 3. Playground acceptance

- [x] 3.1 用 Playground Exchange session feed 验证 Regular 和 Extended 窗口、边界过滤、图表布局/指标更新及模式恢复；保存截图。
  - Exchange session feed 的 5m 视图中，Regular 为 353 bars，Extended 按 `0400-2000:23456` 显示 875 bars；保存 Extended 布局、切回 Regular 后恢复，时区仍为 America/New_York。最后回到默认 24x7 DEMO。截图：`extended-session-regular.png`、`extended-session-filtered.png`、`extended-session-restored.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate extended-session-filtering --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、973 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
