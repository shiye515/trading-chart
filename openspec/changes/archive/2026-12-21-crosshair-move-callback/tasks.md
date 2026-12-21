# Tasks

## 1. Crosshair event behavior

- [x] 1.1 在 `TradingChart.tsx` 定义 `CrosshairMoveEvent` 与 `onCrosshairMove` prop，并在绘制调度中报告本地十字光标数据；在 `TradingChart.test.tsx` 验证 UTC time、原始 Bar、price、pane null 和 leave null。
- [x] 1.2 在 `TradingChart.tsx` 覆盖 `syncCrosshair` 的垂直同步事件及 Bar Replay 可见前缀；在 `TradingChart.test.tsx` 验证接收面板返回最近 Bar、`price: null`、清除回调和无未来数据。

## 2. Public types and documentation

- [x] 2.1 在组件/包根 barrel 导出 `CrosshairMoveEvent`，并在 `tests/package/layout-types.test.ts` 验证 `onCrosshairMove` 在 ESM/CommonJS 的类型；运行 `pnpm build && pnpm test:package`。
- [x] 2.2 在 README 添加 React 使用示例并新增 `.changeset/crosshair-move-callback.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate crosshair-move-callback --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1150 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
