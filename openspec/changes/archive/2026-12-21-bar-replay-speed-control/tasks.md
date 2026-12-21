# Tasks

## 1. Playback speed timing

- [x] 1.1 在 `replaySpeed.ts` 定义默认速度、可选速度和 delay 计算；在 `replaySpeed.test.ts` 验证 0.25×–8× 对应间隔及无效值处理。
- [x] 1.2 在 `TradingChart.tsx` 用所选速度驱动 replay timer，并在 fake-timer tests 中验证 1× 默认、2×、速度切换、暂停、末尾暂停和单步仍只前进一步。

## 2. Replay toolbar control

- [x] 2.1 在 `BottomToolbar.tsx` 和 `styles.ts` 添加可访问的 Replay speed selector；在 `BottomToolbar.test.tsx` 验证默认值、六个选项、选择回调以及 replay 退出时隐藏。

## 3. Documentation and Playground

- [x] 3.1 更新 README 和 `.changeset/bar-replay-speed-control.md` minor changeset；在现有 Playground 以 2× 播放多步并恢复默认单图 DEMO，运行 `pnpm format:check`。
  - Playground 以 2× 从 `383/650` 推进至 `385/650`，随后退出并重入仍保留 `2×`；恢复 `1×` 后退出，页面恢复单图 24×7 DEMO。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate bar-replay-speed-control --strict`；同步 component delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：lint 零警告、format、typecheck、coverage、build、package tests、publint 与 attw 均通过。严格 change 校验有效；全量 specs 3/3 通过（7 条既有长文本提示）；`git diff --check` 通过。publint 建议补充 `engines.node`，无阻断问题；GitHub Actions 待首次 push 后验证。
