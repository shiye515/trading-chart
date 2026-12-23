# Tasks

## 1. Fibonacci Circles geometry and drawing integration

- [x] 1.1 在 `drawings/fibonacciCircles.ts` 实现两锚点全圆投影；在 `fibonacciCircles.test.ts` 验证 11 个 default ratios、1.0 圆穿过第二锚点、线性/对数模式、离屏 center 和退化锚点。
- [x] 1.2 在 `drawings/types.ts`、`icons.tsx`、`LeftToolbar.tsx`、`TradingChart.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 `fibonacciCircles`；在 renderer、hit-test、toolbar、Quick Search、layout 和 `TradingChart.test.tsx` 验证 11 个 circles、ratio/price labels、preview/cancel、锚点编辑和布局恢复。

## 2. Documentation and package release note

- [x] 2.1 在 README 绘图工具文档说明 Fibonacci Circles 双锚点/default ratios/active-scale 行为，新增 `.changeset/fibonacci-circles-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check`、`openspec validate fibonacci-circles-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：96 个测试文件、1327 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `fibonacci-circles-tool` after implementation and full verification, before creating the next change.
