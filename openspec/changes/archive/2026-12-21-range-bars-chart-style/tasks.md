# Tasks

## 1. Range series and renderer

- [x] 1.1 在 `seriesStyles.ts` 实现固定百分比 span、source-close Range bars、多 span 生成与 volume/time 分配；在 `seriesStyles.test.ts` 覆盖默认/自定义 span、反向移动、多 bars、无效 span、递增时间和 volume 守恒。
- [x] 1.2 在 `TradingChart.tsx`、`renderer.ts`、`icons.tsx` 接入 `range` style 与 `rangeBarSizePercent`；在 `renderer.test.ts` 和 `TradingChart.test.tsx` 验证 OHLC 端点、价格定标、source-time crosshair、volume 和原始指标输入。

## 2. Public API and documentation

- [x] 2.1 在 `tests/package/layout-types.test.ts` 验证 ESM/CommonJS `ChartStyle.range` 与 `rangeBarSizePercent` 类型，更新 README styles 文档，新增 `.changeset/range-bars-chart-style.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate range-bars-chart-style --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1270 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长 requirement 提示）；`git diff --check` 通过。`publint` 建议补充 `engines.node`；OpenSpec 提示已同步的 ADDED requirement 若 archive 将被识别为重复，本 change 按约定保持未归档。
