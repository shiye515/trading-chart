# Tasks

## 1. Persisted latest-price guide setting

- [x] 1.1 在 `layoutState.ts` 新增 `showLastPriceLine`，默认 true、序列化到新布局且旧布局缺字段时回退 true；在 `layoutState.test.ts` 验证 hidden round-trip 和 legacy default。
- [x] 1.2 在 `TradingChart.tsx`、`SettingsDialog.tsx` 与 `renderer.ts` 接入 Scales checkbox 并共同隐藏 latest-close guide/tag；在 Settings、renderer 和 `TradingChart.test.tsx` 验证独立隐藏/恢复、legend latest values 保留和 viewport/ticks 不变。

## 2. Documentation

- [x] 2.1 更新 README Settings/price-scale guide 说明并运行 `pnpm format:check`，确认 guide/tag 可独立于 legend 读数隐藏且默认显示。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate last-price-line-visibility --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：91 个测试文件、1209 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
