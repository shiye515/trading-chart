# Tasks

## 1. Renderer 与组件属性

- [x] 1.1 在 `TradingChartProps`、`MainRenderInput` 和 crosshair renderer 接入 `crosshairColor`/`crosshairLineStyle`（默认主题色+虚线，invalid style 回退 dashed）；在 `renderer.test.ts` 与 `TradingChart.test.tsx` 验证 default/custom/invalid styles、本地+同步竖线，以及价格/时间 labels、viewport、callbacks 不受影响。

## 2. Public API 与文档

- [x] 2.1 在 `tests/package/layout-types.test.ts` 校验 ESM/CommonJS `crosshairColor` 和 `crosshairLineStyle` 类型，更新 README options table，新增 `.changeset/crosshair-appearance-options.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. 集成验证

- [x] 3.1 运行 `pnpm check` 与 `openspec validate crosshair-appearance-options --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1236 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
