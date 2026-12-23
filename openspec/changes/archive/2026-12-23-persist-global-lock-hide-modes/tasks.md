# Tasks

## 1. Layout schema and compatibility

- [x] 1.1 在 `layoutState.ts` 增加可选 boolean `lockAll`、`hideAll` 字段，解析缺失值为 false、拒绝非 boolean 值且不改 schema version；在 `layoutState.test.ts` 验证组合 round-trip、旧布局默认 false 和无效值拒绝。

## 2. TradingChart layout capture and restore

- [x] 2.1 在 `TradingChart.tsx` 捕获并恢复两个全局标志，同时保留各对象 locked/hidden 状态；在 `TradingChart.test.tsx` 验证布局 A/B 的不同组合、旧布局默认 false、开关切换不添加对象 history，且不改写对象自身状态。

## 3. Grid workspace isolation

- [x] 3.1 在 `TradingChartGrid.test.tsx` 验证不同 panel 的 Lock all/Hide all 组合随各自 workspace layout 保存和恢复，不串到兄弟 panel。

## 4. Documentation and release note

- [x] 4.1 更新 README 对全局 Lock all/Hide all 和布局恢复行为的说明，并新增 `.changeset/persist-global-lock-hide-modes.md` minor changeset；验证文档、changeset 和格式。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate persist-global-lock-hide-modes --strict`、同步 main spec 后运行 `openspec validate --specs` 与 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1474 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 4/4 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `persist-global-lock-hide-modes` after implementation and full verification, before creating the next change.
