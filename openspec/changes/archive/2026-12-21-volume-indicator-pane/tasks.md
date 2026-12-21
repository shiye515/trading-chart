# Tasks

## 1. Volume built-in definition

- [x] 1.1 在 `indicators/builtins.ts` 新增无输入 Volume definition，生成 Up/Down histogram 列；更新 `builtins.test.ts` 验证内置注册、方向着色分列、原始 volume 和非法数据，运行 `pnpm test builtins.test.ts`。

## 2. Separate-pane rendering

- [x] 2.1 更新 `indicatorRenderer.test.ts` 覆盖 Volume 两种颜色、零基线、零值与 pane clipping；如需调整 renderer，保持每根 bar 只画一个方向柱，运行对应 tests。
- [x] 2.2 更新 `indicators/layout.test.ts` 验证 Volume 单独占据副图并与其它指标纵向堆叠，运行对应 tests。

## 3. Picker and chart lifecycle

- [x] 3.1 更新指标选择器/root tests 覆盖默认 Volume definition 的显示、创建、图例与移除，运行对应 tests。
- [x] 3.2 更新图表测试确认只有活动 Volume indicator 才显示 pane，主图原 volume overlay 不变；覆盖数据更新时重算和布局保存/恢复，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` built-in indicators 用法，新增 `.changeset/volume-indicator-pane.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在 Playground 添加 Volume 指标，验证独立副图、方向颜色、主图 overlay 共存和周期切换；截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter` 添加 Volume，确认 Up/Down 列和 `Volume values` 图例；切换至 1h 后值重算，保存、移除、加载后指标恢复。页面刷新回默认 DEMO。截图：`volume-indicator-playground.png`、`volume-indicator-layout.png`。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate volume-indicator-pane --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：75 个测试文件、789 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
