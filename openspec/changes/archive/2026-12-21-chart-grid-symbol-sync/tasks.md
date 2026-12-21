# Tasks

## 1. Symbol panel controller

- [x] 1.1 在 `TradingChartGridPanelContext.tsx` 增加 symbol publish/apply 与 receiver eligibility；在 `TradingChartGrid.tsx` 加入 `syncSymbol`（默认 false）并只广播给可见可接行情的 sibling；在 `TradingChartGrid.test.tsx` 覆盖默认关闭、hidden、static-data panel、source exclusion 和无回环。
- [x] 1.2 在 `TradingChart.tsx` 的 symbol search selection 广播结果 symbol，接收端使用本地 datafeed 更新但不再广播；在 `TradingChart.test.tsx` 验证静态 data 不变、受控外部 prop 可覆盖和 receiver interval/style 保持。

## 2. Integration tests and Playground

- [x] 2.1 在 `TradingChart.test.tsx` 使用两个独立 synthetic datafeeds 验证搜索选择会让可见 feed-backed charts 切换 symbol 并各自解析；在 `tests/package/layout-types.test.ts` 覆盖 `syncSymbol` 公共类型。
- [x] 2.2 在 `playground/main.tsx` 为 grid 开启 symbol sync；四宫格中搜索选择 ALT，验证其他可见行情源图表切换到 ALT 且各自周期保留，恢复 24×7 DEMO 单图并截图。
  - Playground 从 DEMO 搜索选择 ALT 后，四个可见图均切换为 ALT，原 5m/5m/5m/1h 周期保持；随后选回 DEMO 并恢复单图 24×7 feed。截图：`chart-grid-symbol-sync-alt.png`。

## 3. Documentation and package

- [x] 3.1 更新 README `syncSymbol` behavior，新增 `.changeset/chart-grid-symbol-sync.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate chart-grid-symbol-sync --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1098 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
