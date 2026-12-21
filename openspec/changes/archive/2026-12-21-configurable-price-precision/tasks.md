# Tasks

## 1. Price precision propagation and behavior

- [x] 1.1 在 `TradingChart.tsx` 将可选 `pricePrecision` 传至 renderer 与 legend，并在 `renderer.ts` / legend formatter 优先使用有效 0–10 整数；在 `renderer.test.ts` 与 `TradingChart.test.tsx` 验证 0/3 位、自动回退、无效值及 crosshair/legend raw values 不变。
- [x] 1.2 在 `tests/package/layout-types.test.ts` 加入 `pricePrecision`，运行 `pnpm build && pnpm test:package` 验证 ESM/CommonJS 声明。

## 2. Documentation and release note

- [x] 2.1 更新 README 的价格显示选项并新增 `.changeset/configurable-price-precision.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate configurable-price-precision --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1166 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
