# Tasks

## 1. Trigger callback behavior

- [x] 1.1 在 `TradingChart.tsx` 添加 `PriceAlertEvent` 与 `onPriceAlert`，在 alert 首次触发处回调 raw bar/threshold/direction；在 `TradingChart.test.tsx` 验证 payload、每条提醒只触发一次，以及历史/Replay 不回调。

## 2. Public package contract and documentation

- [x] 2.1 在 `src/components/TradingChart/index.ts` 与 `src/index.ts` 导出 `PriceAlertEvent`；更新 `tests/package/layout-types.test.ts` 验证 ESM/CommonJS 类型，并运行 `pnpm build && pnpm test:package`。
- [x] 2.2 在 README 的 alert callback 示例中说明事件字段，并新增 `.changeset/price-alert-callback.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate price-alert-callback --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：90 个测试文件、1184 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
