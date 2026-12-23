# Tasks

## 1. Layout schema and compatibility

- [x] 1.1 在 `layoutState.ts` 增加可选的 `magnetMode` 字段，接受 Off/Weak/Strong 且不改 schema version；在 `layoutState.test.ts` 验证三态 round-trip、缺字段默认 Off、非法值拒绝。

## 2. TradingChart layout capture and restore

- [x] 2.1 在 `TradingChart.tsx` 的 layout capture 保存当前 Magnet mode，并在 restore 时替换当前模式；在 `TradingChart.test.tsx` 验证两个布局分别还原其 mode、旧布局加载后为 Off，且既有绘图对象/history 不被修改。

## 3. Grid workspace isolation

- [x] 3.1 在 `TradingChartGrid.test.tsx` 验证不同 panel 保存的 Magnet modes 随各自 workspace layout 独立恢复，不串到兄弟 panel。

## 4. Documentation and release note

- [x] 4.1 更新 README 中 Magnet mode 说明并新增 `.changeset/persist-drawing-magnet-mode.md` minor changeset；验证文档及 changeset 存在且格式正确。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate persist-drawing-magnet-mode --strict`、同步 main spec 后运行 `openspec validate --specs` 与 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1468 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `persist-drawing-magnet-mode` after implementation and full verification, before creating the next change.
