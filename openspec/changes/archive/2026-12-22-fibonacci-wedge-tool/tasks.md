# Tasks

## 1. Fibonacci Wedge geometry

- [x] 1.1 在 `drawings/fibonacciWedge.ts` 实现两锚点、±45° 十一档弧线/边界/填充；在 `fibonacciWedge.test.ts` 验证默认 ratios、1.0 与第二锚点对齐、线性/log scale、离屏 origin 和退化 anchors。

## 2. Drawing integration

- [x] 2.1 在 `drawings/types.ts`、`icons.tsx`、`LeftToolbar.tsx`、`TradingChart.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 `fibonacciWedge`；在 renderer/hit-test tests 验证 arc levels、边界、填充和命中，在 toolbar/Quick Search/layout tests 验证注册和双锚点持久化，并在 `TradingChart.test.tsx` 验证 preview/cancel、编辑与 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README 说明双锚点、默认 levels、wedge boundaries/fill 和活动价格轴行为，新增 `.changeset/fibonacci-wedge-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate fibonacci-wedge-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 第二次运行通过：98 个测试文件、1349 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。首次 full run 的 touch long-press price-menu test 隔离复测通过，第二次完整 gate 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `fibonacci-wedge-tool` after implementation and full verification, before creating the next change.
