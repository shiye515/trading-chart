# Tasks

## 1. Visible range state and requests

- [x] 1.1 在 `TradingChart.tsx` 添加 `visibleTimeRange` prop 和外部 range 应用逻辑，并从组件/包根导出 `TimeRange`；在 `TradingChart.test.tsx` 验证范围 prop 改变、绘图区重设尺寸和未覆盖数据时的行为。
- [x] 1.2 在 viewport scheduler 与 `syncTimeScale` receiver 中实现 `onVisibleTimeRangeChange` 请求/观察回调；在 `TradingChart.test.tsx` 验证受控平移等待 prop、非受控回调和 prop 更新不回调。

## 2. Public package and Playground

- [x] 2.1 在 `tests/package/layout-types.test.ts` 覆盖 `TimeRange`、`visibleTimeRange` 和 callback 的 ESM/CJS 类型，并运行 `pnpm build && pnpm test:package`。
- [x] 2.2 更新 README 和 `.changeset/visible-time-range-api.md` minor changeset；在现有 Playground 中设置外部可见区间、平移并通过父组件更新 prop，恢复默认 24×7 DEMO，运行 `pnpm format:check`。
  - Playground 在 24×7 主图触发两次 wheel range request，画布哈希由 `3403837879` 变为 `2345693612` 再变为 `3375811057`，父组件更新 visibleTimeRange prop；之后切回默认单图 DEMO。截图 API 超时，页面 DOM 状态确认已恢复。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate visible-time-range-api --strict`；同步 component/package delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：87 个测试文件、1135 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
