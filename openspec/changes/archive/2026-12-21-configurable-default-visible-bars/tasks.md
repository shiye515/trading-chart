# Tasks

## 1. Configurable viewport and history target

- [x] 1.1 在 `TradingChart.tsx` 新增并校验 `defaultVisibleBars`（整数 1–6000，默认 650），把有效值接入全部默认视野/reset fit 调用；在 `TradingChart.test.tsx` 验证 omitted/custom/invalid values、data replacement 和 explicit `visibleTimeRange` precedence。
- [x] 1.2 在 `useDatafeed.ts` 接收相同 count 并用于 initial history goal/left-edge page target；在 `useDatafeed.test.tsx` 验证自定义 count 装载足量 history、provider `noData` 时取可用数据为止且请求未重复。

## 2. Public prop and documentation

- [x] 2.1 在 `TradingChartProps` barrels/package fixture 更新 `defaultVisibleBars` 的 ESM/CommonJS 类型，在 README 说明范围/默认和范围优先级，新增 `.changeset/configurable-default-visible-bars.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate configurable-default-visible-bars --strict`；同步 component/package deltas 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1224 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
