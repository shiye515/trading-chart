# Tasks

## 1. Layout schema and compatibility

- [x] 1.1 在 `layoutState.ts` 增加可选 boolean `stayInDrawingMode` 字段，解析缺失值为 false、拒绝非 boolean 值且不改 schema version；在 `layoutState.test.ts` 验证 true/false round-trip、旧布局默认 false 和无效值拒绝。

## 2. TradingChart layout capture and restore

- [x] 2.1 在 `TradingChart.tsx` 的 layout capture 保存当前偏好，并在恢复布局时更新该 boolean 但继续将活动工具设为 Cursor；在 `TradingChart.test.tsx` 验证开关状态、提交后的工具行为、旧布局默认关闭和布局不恢复此前工具选择。

## 3. Grid workspace isolation

- [x] 3.1 在 `TradingChartGrid.test.tsx` 验证不同 panel 的布局分别保存/恢复 Stay in drawing mode，且不串到兄弟 panel。

## 4. Documentation and release note

- [x] 4.1 更新 README 中 Stay in drawing mode 说明并新增 `.changeset/persist-stay-in-drawing-mode.md` minor changeset；验证文档、changeset 和格式。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate persist-stay-in-drawing-mode --strict`、同步 main spec 后运行 `openspec validate --specs` 与 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1471 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `persist-stay-in-drawing-mode` after implementation and full verification, before creating the next change.
