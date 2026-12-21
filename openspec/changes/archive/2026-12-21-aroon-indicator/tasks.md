# Tasks

## 1. Aroon calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现默认 period 25 的 Aroon Up/Down；在 `builtins.test.ts` 验证 lookback endpoints、ties、0–100 bounds、warm-up 和 invalid-window recovery，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 和 package tests，验证 `aroon` id、inputs、两条 line plots 和 separate pane，运行相关 tests。

## 2. Aroon pane and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 renderer tests，验证固定 0–100 scale 与 30/70 guides，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、周期设置、数据更新、移除与布局恢复，运行 `pnpm test TradingChart.test.tsx -t "Aroon Indicator"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 指标表与 Aroon 公式说明，新增 `.changeset/aroon-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 Aroon Indicator、修改 length、切换周期并恢复布局；确认 0–100 pane 与 30/70 guides，截图存入本 change 并记录结果。
  - 使用内存适配器设置 length=10；5m Aroon Up/Down 为 40/100，1h 为 80/0。恢复布局后 interval 回到 5m 且 length=10；最后返回默认 DEMO。固定 0–100 scale 和 30/70 guides 另由 renderer tests 验证。截图：`aroon-playground.png`、`aroon-hourly.png`、`aroon-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate aroon-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、858 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 和 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
