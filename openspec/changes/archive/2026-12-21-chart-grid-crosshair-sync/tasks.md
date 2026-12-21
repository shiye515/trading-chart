# Tasks

## 1. Time-to-plot mapping

- [x] 1.1 在 `gridCrosshairSync.ts` 实现最近 bar 索引与 viewport 内 x 映射；在 `gridCrosshairSync.test.ts` 覆盖精确时间、非整周期最近值、空数据、视窗外时间与区间边界。

## 2. Crosshair rendering and broadcast

- [x] 2.1 在 `renderer.ts` 添加 vertical-only synced guide 和时间轴标签，并在 `renderer.test.ts` 验证本地 crosshair 优先、同步模式不绘制水平价线。
- [x] 2.2 扩展 `TradingChartGridPanelContext.tsx` 和 `TradingChart.tsx` 广播/接收同步 UTC 时间、更新本地图例而不改 viewport；在 `TradingChart.test.tsx` 验证 pointer leave/axis/drawing 清理且本地十字光标语义保留。
- [x] 2.3 在 `TradingChartGrid.tsx` 增加 `syncCrosshair`（默认 false），只广播到可见兄弟面板；在 `TradingChartGrid.test.tsx` 验证 opt-in 开关、源 panel 排除、focus/hidden panels 和关闭清理。

## 3. Playground acceptance

- [x] 3.1 在 `playground/main.tsx` 为多图 grid 启用时间同步；在 Playground 悬停 DEMO、ACME、ALT 验证所有可见图的垂直 guide 和本地 legend 值同步且视野不动，恢复默认单图并截图。
  - Playground 实测在四宫格内 DEMO 悬停后，四个 panel 均出现对应时间的垂直 guide；5m 面板同步同一时间，1h DEMO 贴近其本地最近 bar，legend 保持各自行情。指针离开后 guide 清除，最后恢复单图 24×7 DEMO。截图：`chart-grid-synced-crosshair.png`。

## 4. Documentation and package

- [x] 4.1 更新 README syncCrosshair prop 和约束，新增 `.changeset/chart-grid-crosshair-sync.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate chart-grid-crosshair-sync --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 与 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1078 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
