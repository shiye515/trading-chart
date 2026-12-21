# Tasks

## 1. Latest viewport and control

- [x] 1.1 在 `TradingChart.tsx` 计算 latest-view 状态并实现保留 barSpacing/price scale 的回到最新操作；在 `TradingChart.test.tsx` 验证显示条件、最新端对齐、范围/光标清除和受控/grid 请求。
- [x] 1.2 在 `BottomToolbar.tsx` 添加条件显示的 accessible `Go to latest bar` 按钮；在 `BottomToolbar.test.tsx` 验证显示/隐藏条件、无数据/replay 状态和点击回调。

## 2. Documentation and release note

- [x] 2.1 更新 README 的底栏/历史浏览说明并新增 `.changeset/go-to-latest-bar.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate go-to-latest-bar --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1159 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
