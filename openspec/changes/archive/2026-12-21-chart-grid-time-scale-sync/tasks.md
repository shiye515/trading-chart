# Tasks

## 1. Panel time-range controller

- [x] 1.1 在 `TradingChartGridPanelContext.tsx` 增加 UTC `TimeRange` publish/apply controller；在 `TradingChartGrid.tsx` 加入 `syncTimeScale`（默认 false）并只广播给可见 sibling；在 `TradingChartGrid.test.tsx` 验证 opt-in、hidden panel 过滤、源 panel 排除和不回环。
- [x] 1.2 在 `TradingChart.tsx` 收到同步范围时复用 `viewportForTimeRange` 更新自身 viewport、保留 price scale；在 `TradingChart.test.tsx` 验证数据历史不足时保持视野不变且接收端不再广播。

## 2. Pan and zoom propagation

- [x] 2.1 在 `TradingChart.tsx` 的正常 cursor 拖动平移与 wheel zoom 后发布 `visibleTimeRange`；在 `TradingChart.test.tsx` 验证真实两图同步 UTC 窗口、wheel zoom 和本地价格轴不联动。
- [x] 2.2 在 Playground 为 grid 开启 time-scale sync；拖动 DEMO 并滚轮缩放，验证其它可见面板时间视野跟随且网格布局不变，截图并恢复默认单图 DEMO。
  - Playground 在四宫格 5m 模式下拖动并滚轮缩放 DEMO；两个 DEMO 面板画布哈希分别由 `f84b50bd`/`64a90656` 对齐到 `dd15c6fb`，滚轮后又同步变为 `6f6fd635`。布局保持四宫格，随后恢复单图 24×7 DEMO。截图：`chart-grid-time-scale-pan.png`。

## 3. Documentation and package

- [x] 3.1 更新 README `syncTimeScale` opt-in behavior，新增 `.changeset/chart-grid-time-scale-sync.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate chart-grid-time-scale-sync --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1088 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
