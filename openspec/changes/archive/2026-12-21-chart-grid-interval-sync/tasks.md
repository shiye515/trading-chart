# Tasks

## 1. Panel interval controller

- [x] 1.1 在 `TradingChartGridPanelContext.tsx` 增加 interval request context/controller；在 `TradingChartGrid.tsx` 加入 `syncInterval`（默认 false）并只向可见 sibling 广播；在 `TradingChartGrid.test.tsx` 验证默认关闭、opt-in、源面板排除、隐藏面板和无回环。
- [x] 1.2 在 `TradingChart.tsx` 从周期菜单与范围标签广播用户请求，接收 grid interval 时关闭再广播；验证静态数据 disabled 不变、受控 `interval` 只触发 `onIntervalChange`。

## 2. Integration tests and Playground

- [x] 2.1 在 `TradingChart.test.tsx` 用真实多图 `TradingChartGrid` 验证面板一选择 `1h` 后可见 sibling 分别加载自己的 1h 行情；覆盖范围标签请求和菜单请求。
- [x] 2.2 在 `playground/main.tsx` 为 grid 开启 interval sync；在现有 Playground 从任一 panel 切换 5m/1h，验证其他可见面板周期同步、symbol 独立且网格布局不变，恢复默认单图 DEMO 并截图。
  - Playground 确认从 ACME 的周期菜单同步 1h，并从 ALT 的 5y 范围标签同步 1W；符号仍为 DEMO/ACME/ALT/DEMO，页面最后恢复单图 24×7 DEMO。截图：`chart-grid-interval-sync-weekly.png`。

## 3. Documentation and package

- [x] 3.1 更新 README interval sync behavior，新增 `.changeset/chart-grid-interval-sync.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate chart-grid-interval-sync --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1083 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
