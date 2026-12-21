# Tasks

## 1. Kagi transform and renderer

- [x] 1.1 在 `seriesStyles.ts` 实现 Kagi source-close path 和反转阈值 normalization；在 `seriesStyles.test.ts` 验证上/下行延伸、百分比反转、invalid input 与 Yang/Yin swing break。
- [x] 1.2 在 `TradingChart.tsx`/`renderer.ts` 接入 Kagi menu/style、Kagi path rendering 与价格定标；在 `renderer.test.ts` 和 `TradingChart.test.tsx` 验证 source-time alignment、crosshair/volume/indicator 输入保留和样式切换不重取数据。

## 2. Public API and documentation

- [x] 2.1 在 `tests/package/layout-types.test.ts` 验证 ESM/CommonJS `ChartStyle.kagi` 和 `kagiReversalPercent` 类型，更新 README styles 文档，新增 `.changeset/kagi-chart-style.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate kagi-chart-style --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1251 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长 requirement 提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
