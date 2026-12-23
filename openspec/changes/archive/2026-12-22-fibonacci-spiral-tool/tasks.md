# Tasks

## 1. Fibonacci Spiral geometry

- [x] 1.1 在 `drawings/fibonacciSpiral.ts` 实现四圈顺时针黄金比螺线投影；在 `fibonacciSpiral.test.ts` 验证四分之一圈增长率、起点/方向、线性与对数 scale、离屏中心和退化锚点。

## 2. Drawing integration

- [x] 2.1 在 `drawings/types.ts`、`icons.tsx`、`LeftToolbar.tsx`、`TradingChart.tsx`、`ObjectTreeDialog.tsx`、`quickSearchCommands.ts`、`layoutState.ts`、`drawings/renderer.ts` 和 `drawings/hitTest.ts` 接入 `fibonacciSpiral`；在 renderer/hit-test tests 验证四圈曲线与选取，在 toolbar/Quick Search/layout tests 验证注册和双锚点持久化，并在 `TradingChart.test.tsx` 验证 preview/cancel、移动编辑和 layout restore。

## 3. Documentation and release note

- [x] 3.1 在 README 说明双锚点 Fibonacci Spiral 和黄金比四分之一圈增长，新增 `.changeset/fibonacci-spiral-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate fibonacci-spiral-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：97 个测试文件、1338 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `fibonacci-spiral-tool` after implementation and full verification, before creating the next change.
