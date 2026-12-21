# Tasks

## 1. Keyboard crosshair behavior

- [x] 1.1 在 `TradingChart.tsx` 的 focused plot key handler 中实现 Cursor 模式左右键步进、无活动 crosshair 的起点、可见边界 clamp 和 Escape 清除；在 `TradingChart.test.tsx` 验证相邻 bar、保持 price level、首/末边界和 viewport 不变。
- [x] 1.2 验证非 Cursor 绘图模式忽略左右键，且 `syncCrosshair` 时键盘移动同步 UTC time 并触发 `onCrosshairMove`；在 `TradingChart.test.tsx` 覆盖忽略、清除与接收面板行为。

## 2. Documentation and release note

- [x] 2.1 在 README 记录左右键十字光标导航，并新增 `.changeset/keyboard-crosshair-navigation.md` minor changeset；运行 `pnpm format:check`。

## 3. Integration verification

- [x] 3.1 运行 `pnpm check` 与 `openspec validate keyboard-crosshair-navigation --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1152 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
