# Tasks

## 1. Grid focus behavior

- [x] 1.1 在 `TradingChartGrid.tsx` 增加 panel focus/restore state 和可访问控件；在 `TradingChartGrid.test.tsx` 覆盖 focus、恢复原 preset/split、切换布局退出 focus 和 children 状态保留。
- [x] 1.2 在 `styles.ts` 添加 focus/restore overlay 控件的 hover、键盘 focus 和暗色适配样式；在 grid tests 检查单图不显示控件、多图控件有可访问名称。

## 2. Playground acceptance

- [x] 2.1 在 Playground 调整四宫格 split 后 focus 不同 panel 并恢复；验证原布局和比例恢复、图表状态保持，截图并恢复默认 DEMO。
  - Playground 验证四图聚焦/恢复、切换布局退出聚焦，分区比例和所有图表实例均保留。最后回到单图 24×7 DEMO。截图：`chart-grid-focused-panel.png`。

## 3. Documentation and package

- [x] 3.1 更新 README grid focus usage，新增 `.changeset/chart-grid-focus-panel.md` minor changeset，运行 `pnpm format:check` 与 `pnpm test:package`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate chart-grid-focus-panel --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 与 `git diff --check`，记录结果。
  - `pnpm check` 通过：84 个测试文件、1058 个 unit tests、11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 和 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（6 条既有长文本提示）；diff whitespace 检查通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
