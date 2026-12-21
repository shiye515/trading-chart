# Tasks

## 1. Point & Figure series and renderer

- [x] 1.1 在 `seriesStyles.ts` 实现固定 box grid、X/O 列、三盒反转与每列 source-time/volume state；在 `seriesStyles.test.ts` 覆盖默认/自定义参数、多盒扩展、反转、invalid/zero-size 和 volume 不重复。
- [x] 1.2 在 `TradingChart.tsx`、`renderer.ts`、`icons.tsx` 接入 `pointAndFigure`；在 `renderer.test.ts` 与 `TradingChart.test.tsx` 验证 X/O 绘制、列等宽、source-time crosshair、价格定标、volume 聚合和指标仍使用原始 bars。

## 2. Public API and documentation

- [x] 2.1 在 `tests/package/layout-types.test.ts` 验证 ESM/CommonJS `ChartStyle.pointAndFigure` 与 box/reversal props 类型，更新 README styles 文档，新增 `.changeset/point-and-figure-chart-style.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate point-and-figure-chart-style --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1261 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长 requirement 提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
