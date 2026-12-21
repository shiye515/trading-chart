# Tasks

## 1. Persisted volume overlay state

- [x] 1.1 在 `layoutState.ts` 新增独立 `showVolumeOverlay` 状态，默认 true、序列化到新布局且旧布局缺失字段时回退 true；在 `layoutState.test.ts` 验证新旧布局兼容及与 legend `showVolume` 独立。
- [x] 1.2 在 `TradingChart.tsx`、`SettingsDialog.tsx` 和 `renderer.ts` 接入 `Show volume bars in price plot` 开关，只 guard 主图 histogram；在 SettingsDialog 与 renderer tests 验证隐藏/恢复、主图数据/视野不变且 separate Volume/legend 不受影响。

## 2. Documentation

- [x] 2.1 更新 README Settings/volume overlay 说明并运行 `pnpm format:check`，验证设置位置、默认值和独立状态描述。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate price-pane-volume-visibility --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1201 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
