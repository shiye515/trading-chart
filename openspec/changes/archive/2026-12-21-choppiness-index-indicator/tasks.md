# Tasks

## 1. CHOP calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 period 14、最小 2 的 CHOP；在 `builtins.test.ts` 验证 logarithmic formula、first-bar true range、warm-up、zero-span null、invalid reset 和 overflow，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `choppinessIndex` ID、period bounds 和 single-line separate pane，运行相关 tests。

## 2. Bounded pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证固定 0–100 scale 与 38.2/61.8 guides，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、length 修改、data revision、移除和 layout restore，运行 `pnpm test TradingChart.test.tsx -t "Choppiness Index"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` built-in 表及 CHOP 公式说明，新增 `.changeset/choppiness-index-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 CHOP、修改 length、切换 interval 并恢复 layout；确认 bounded pane 和 38.2/61.8 guides，截图存入本 change 并记录结果。
  - 使用内存适配器设置 Length=5；5m CHOP 为 65.09，1h 为 34.04。固定 0–100 和 38.2/61.8 guides 由 renderer tests 验证；布局恢复后回到 5m，Length=5 且最小值为 2，最后返回默认 DEMO。截图：`chop-playground.png`、`chop-hourly.png`、`chop-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate choppiness-index-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、910 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
