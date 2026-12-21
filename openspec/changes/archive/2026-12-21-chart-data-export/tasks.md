# Tasks

## 1. CSV export utility

- [x] 1.1 在 `chartDataExport.ts` 实现有效 OHLCV 行筛选、UTC CSV 序列化、安全文件名和可注入下载环境；在 `chartDataExport.test.ts` 覆盖空数据、UTC 时间、CSV 内容、文件名与下载失败。

## 2. Chart actions

- [x] 2.1 在 `quickSearchCommands.ts` 与 `ChartContextMenu.tsx` 添加 Export chart data 入口和无数据禁用行为；在对应 UI tests 验证菜单项可用性与 action dispatch。
- [x] 2.2 在 `TradingChart.tsx` 从 `replayBars` 导出源 OHLCV，并通过 Quick Search 与 context menu 共用反馈；在 `TradingChart.test.tsx` 验证两入口、回放截止、style 不改变内容与失败提示。

## 3. Documentation and Playground

- [x] 3.1 更新 README 和 `.changeset/chart-data-export.md` minor changeset；在现有 Playground 下载 CSV 并检查文件头、DEMO/周期命名和已加载行数，运行 `pnpm format:check`。
  - Playground 下载名为 `DEMO_5m_…_data.csv`，表头为 `time,open,high,low,close,volume`，输出 651 根已加载 OHLCV 行，状态显示下载成功；图表保持单图 24×7 DEMO。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate chart-data-export --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：87 个测试文件、1130 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
