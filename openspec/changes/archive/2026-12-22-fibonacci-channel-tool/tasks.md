# Tasks

## 1. Fibonacci Channel geometry and renderer

- [x] 1.1 在 `drawings/fibonacciChannel.ts` 实现三锚点 price-space levels 和投影；在 `fibonacciChannel.test.ts` 验证默认 ratios、线性/对数模式、锚点有效性与 degenerate offset。
- [x] 1.2 在 `drawings/types.ts`、`LeftToolbar.tsx`、`TradingChart.tsx`、`drawings/renderer.ts`、`drawings/hitTest.ts` 和 Quick Search 接入 `fibonacciChannel`；在 renderer/hit-test/TradingChart tests 验证三阶段预览、9 条 level rays、标签、三锚点编辑、移动和 crosshair/scale 对齐。

## 2. User documentation and package release note

- [x] 2.1 在 README 绘图工具文档中说明 Fibonacci Channel 的三锚点/default ratios/active scale 行为，新增 `.changeset/fibonacci-channel-tool.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check`、`openspec validate fibonacci-channel-tool --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：92 个测试文件、1281 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、package tests、publint 与 attw 通过。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `fibonacci-channel-tool` after implementation and full verification, before creating the next change.
