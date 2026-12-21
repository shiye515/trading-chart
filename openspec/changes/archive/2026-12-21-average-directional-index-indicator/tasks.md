# Tasks

## 1. ADX calculation and registration

- [x] 1.1 在 `indicators/builtins.ts` 实现 period 14 的 +DI/−DI/ADX；在 `builtins.test.ts` 验证 directional ties、TR/DM seed、ADX warm-up、flat movement、invalid recovery 和 numeric gaps，运行 `pnpm test builtins.test.ts`。
- [x] 1.2 更新 registry、picker/root、`src/index.test.ts` 与 package tests，验证 `averageDirectionalIndex` id、default Length、三条 line plots 和 separate pane，运行相关 tests。

## 2. Bounded-pane rendering and lifecycle

- [x] 2.1 更新 `indicatorRenderer.ts` 和 tests，验证 ADX 使用固定 0–100 轴、绘制 25 threshold 和零线，运行 renderer tests。
- [x] 2.2 更新 `TradingChart.test.tsx` 验证添加、period 设置、数据更新、移除与布局恢复，运行 `pnpm test TradingChart.test.tsx -t "Average Directional Index"`。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` 内置指标表和 ADX 公式说明，新增 `.changeset/average-directional-index-indicator.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 添加 ADX、设置 period、切换 interval 并恢复布局；确认三条线和 25 guide，截图存入本 change 并记录结果。
  - 使用内存适配器设置 period=5；5m ADX/+DI/−DI 为 31.50/8.16/16.93，1h 为 31.10/13.40/24.02。固定 0–100 scale 和 25/0 guides 由 renderer tests 验证；恢复布局后回到 5m 且 period=5，最后返回默认 DEMO。截图：`adx-playground.png`、`adx-hourly.png`、`adx-layout-restored.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate average-directional-index-indicator --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、879 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
