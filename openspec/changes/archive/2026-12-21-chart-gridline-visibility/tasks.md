# Tasks

## 1. Persisted grid settings

- [x] 1.1 在 `layoutState.ts` 新增 `showHorizontalGrid` 与 `showVerticalGrid` 两个默认 true 的布局字段，旧布局缺失字段时各自回退 true；在 `layoutState.test.ts` 验证独立 round-trip 和 legacy defaults。
- [x] 1.2 在 `TradingChart.tsx` 与 `SettingsDialog.tsx` 增加 Appearance 横/纵 grid checkboxes，接入 `renderer.ts` 独立跳过对应方向的 grid loops；在 settings/renderer/TradingChart tests 验证独立关闭/恢复并保持 tick labels、bars 和 viewport。

## 2. Documentation

- [x] 2.1 更新 README chart settings/grid description 并运行 `pnpm format:check`，确认两个开关、默认值和布局保存行为有说明。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate chart-gridline-visibility --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1205 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
