# Tasks

## 1. Keyboard Replay stepping

- [x] 1.1 在 `TradingChart.tsx` 的 focused plot key handler 中区分 active Replay 与 crosshair 导航；左右键单步、先暂停并夹在边界；在 `TradingChart.test.tsx` 验证前进、后退、播放中暂停、边界和 replay-selection 忽略。
- [x] 1.2 在 `TradingChart.test.tsx` 验证 Replay 外方向键仍按可见 bar 移动 crosshair，并运行聚焦 replay/keyboard tests。

## 2. Integration verification

- [x] 2.1 运行 `pnpm check` 与 `openspec validate keyboard-bar-replay --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：88 个测试文件、1167 个 unit tests 和 11 个 package tests；lint 零警告，format、typecheck、coverage、build、publint 与 attw 通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
