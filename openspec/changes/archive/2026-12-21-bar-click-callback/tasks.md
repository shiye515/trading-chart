# Tasks

## 1. Bar click behavior

- [x] 1.1 在 `TradingChart.tsx` 增加 `BarClickEvent` 与 `onBarClick`，并映射到原始 Bar/time/price；在 `TradingChart.test.tsx` 验证主窗格、indicator pane 和 Bar Replay 点击事件。
- [x] 1.2 在 `TradingChart.tsx` 过滤拖动、轴点击、绘图命中和 Replay start selection；在 `TradingChart.test.tsx` 验证这些手势不调用 `onBarClick`，普通点击只报告一次且不改变 viewport。

## 2. Public types and documentation

- [x] 2.1 在组件/包根 barrel 导出 `BarClickEvent`；在 `tests/package/layout-types.test.ts` 验证 `onBarClick` 在 ESM/CommonJS 的类型，并运行 `pnpm build && pnpm test:package`。
- [x] 2.2 在 README 添加 `onBarClick` 使用示例并新增 `.changeset/bar-click-callback.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate bar-click-callback --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1154 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
