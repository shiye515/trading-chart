# Tasks

## 1. Pane geometry and persistence

- [x] 1.1 在 `indicators/layout.ts` 支持可选的 indicator pane height ratios 并执行 48–140px/price 120px 约束；在 `layout.test.ts` 覆盖默认分配、ratio 分配和空间不足。
- [x] 1.2 在 `layoutState.ts` 添加可选 pane ratios 的序列化/校验/恢复；在 `layoutState.test.ts` 验证新布局往返、非法值拒绝和旧布局缺省兼容。

## 2. Accessible pane resize controls

- [x] 2.1 在 `TradingChart.tsx` 渲染可拖动、可键盘操作的 pane separators，resize 时只调整相邻 panes 并保持主图时间视野；在 `TradingChart.test.tsx` 验证 pointer bounds、ArrowUp/Down、无副图时无 separator 和 crosshair/input 不触发平移。
- [x] 2.2 保存并恢复 indicator pane ratios 到 chart layout；在 `TradingChart.test.tsx` 通过 Chart layouts 验证 resize 后 reload 还原各 pane proportions。

## 3. Documentation and Playground

- [x] 3.1 更新 README 指标副图拖动与键盘操作说明，新增 `.changeset/indicator-pane-resizing.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。
- [x] 3.2 在 Playground 添加 RSI/MACD 副图并验证拖动与键盘调整、容器 resize 后比例保持，恢复默认单图并保存截图。
  - Playground 调整后 pane ratios 为约 0.133/0.185；viewport 高度变化后变为约 0.134/0.184，维持比例，截图：`indicator-pane-resizing-playground.png`。随后移除 RSI/MACD 并恢复单图 24×7 DEMO。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate indicator-pane-resizing --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1106 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
