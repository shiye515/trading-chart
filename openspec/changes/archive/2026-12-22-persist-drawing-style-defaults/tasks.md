# Tasks

## 1. Layout schema and compatibility

- [x] 1.1 在 `layoutState.ts` 增加可选的 per-tool `drawingStyleDefaults` 字段，校验只允许受支持线工具类型及合法 `DrawingStyle`；在 `layoutState.test.ts` 验证默认映射 round-trip、空映射省略、旧布局字段缺失默认为空、非法 key/style 拒绝且 schema version 不变。

## 2. TradingChart layout capture and restore

- [x] 2.1 在 `TradingChart.tsx` 的 layout capture 中保存当前默认覆盖映射，restore 时以 layout 值替换当前映射，缺失时清空；在 `TradingChart.test.tsx` 验证两个布局保存不同默认后分别还原、重置后保存还原为内置值以及旧布局清除当前覆盖。

## 3. Grid layout compatibility

- [x] 3.1 在 `TradingChartGrid.test.tsx` 验证每个 panel 的 layout capture/restore 分别保留自己的 line-tool defaults，不串到兄弟 panel。

## 4. Documentation and release note

- [x] 4.1 在 README Drawings 文档说明线工具默认样式随 chart layout 保存和恢复，新增 `.changeset/persist-drawing-style-defaults.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate persist-drawing-style-defaults --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1466 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `persist-drawing-style-defaults` after implementation and full verification, before creating the next change.
