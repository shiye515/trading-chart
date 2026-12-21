# Tasks

## 1. Replay state and data visibility

- [x] 1.1 在 `TradingChart.tsx` 实现 replay cursor、prefix series、viewport snapshot/restore 和 1-second timer；在 `TradingChart.test.tsx` 验证 cursor 截断、end pause、step 与 symbol change，运行 replay tests。
- [x] 1.2 在 `TradingChart.tsx` 确保 indicators/comparison data 不显示 cursor 之后的数据；在 `TradingChart.test.tsx` 验证 indicators 随 replay prefix 更新，并在 `comparison.test.ts` 验证 comparison 截断，运行相关 tests。

## 2. Replay toolbar controls

- [x] 2.1 更新 `BottomToolbar.tsx` 与 styles 加入 Replay/Play/Pause/Step/Exit 和位置标签；在 `BottomToolbar.test.tsx` 验证 enabled/disabled 与 labels。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证从当前可见范围最左 bar 开始、pause/resume、step、exit restores viewport，以及 symbol change exits replay。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` Bar Replay 操作说明并新增 `.changeset/bar-replay.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 将时间范围平移至历史位置，启动 replay、step/pause/resume 并退出；确认末尾数据隐藏、结束时暂停、退出恢复 viewport，截图存入本 change 并记录结果。
  - 在默认 5m/650-bar DEMO 上于历史位置启动，cursor=382/650；Step 后到 384，Play 1 秒后到 385，Pause 保持不再推进。Exit 恢复 650 bars 且清除 replay position，最后返回默认 DEMO。自动播放到数据末尾暂停由 root fake-timer test 验证。截图：`replay-active.png`、`replay-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate bar-replay --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、935 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
