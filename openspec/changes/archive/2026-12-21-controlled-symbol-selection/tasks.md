# Tasks

## 1. Controlled symbol selection

- [x] 1.1 在 `TradingChart.tsx` 添加 `onSymbolChange` 并以 `symbol`+callback 作为受控模式；在 `TradingChart.test.tsx` 验证受控 search 等待 prop、uncontrolled local update/notification 和外部 prop 覆盖。
- [x] 1.2 在 `TradingChart.tsx` 的 `syncSymbol` receiver 与 chart layout restore 中复用受控/非受控策略；在 `TradingChart.test.tsx` 验证 controlled grid receiver 回调，以及不同 symbol 的布局 restore 原子失败并可重试。

## 2. Public package type and integration

- [x] 2.1 在 `tests/package/layout-types.test.ts` 覆盖 `onSymbolChange` ESM/CJS prop 类型，并运行 `pnpm test:package`。
- [x] 2.2 在真实 Playground grid 中由父组件控制 DEMO→ALT→DEMO，验证回调请求、prop 更新及不同 panel interval 保留；恢复默认 24×7 DEMO。
  - Playground 从受控 primary panel 选择 ALT 后四个 chart 均切到 ALT，周期仍为 5m/5m/5m/1h；选回 DEMO 后恢复单图 24×7 feed。截图：`controlled-symbol-selection-alt.png`。

## 3. Documentation and package

- [x] 3.1 更新 README controlled symbol behavior，新增 `.changeset/controlled-symbol-selection.md` minor changeset，运行 `pnpm format:check`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate controlled-symbol-selection --strict`；同步 component 与 package delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：86 个测试文件、1109 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
