# Tasks

## 1. Line Break transformation and rendering

- [x] 1.1 在 `seriesStyles.ts` 实现固定 3-line close reversal transform；在 `seriesStyles.test.ts` 验证续行、三线阈值反转、空槽、volume carry、时间对齐和无效输入。
- [x] 1.2 更新 `renderer.ts` 隐藏零 range Line Break 槽并绘制无影线实体；更新图标、样式菜单及 `renderer.test.ts` / `StyleMenu.test.tsx` 验证显示与选择。
- [x] 1.3 更新 `TradingChart.tsx` 对 Line Break 使用 transformed display bars 并维持源指标对齐；在 `TradingChart.test.tsx` 验证样式切换、time crosshair、volume 和 indicators。

## 2. Persistence and documentation

- [x] 2.1 更新布局/根/包测试验证 Line Break 样式可保存恢复且 public `ChartStyle` 类型包含 `lineBreak`。
- [x] 2.2 更新 README 样式列表和 3-line rule 说明，新增 `.changeset/line-break-chart-style.md` minor changeset，运行 `pnpm format:check`。

## 3. Playground acceptance

- [x] 3.1 在 Playground 5m/1h 数据上切换 Line Break，确认已生成线与空槽、volume 累计和布局恢复，保存截图。
  - 5m 及 1h DEMO 均可选 Line Break；两个样式下时间轴保留 650 个 source slot。保存 1h Line Break 布局，切换 Candles 后重新加载，恢复为 1h Line Break；最终回到默认 5m Candles DEMO。截图：`line-break-active.png`、`line-break-restored.png`、`line-break-1h.png`、`line-break-1h-restored.png`。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check` 与 `openspec validate line-break-chart-style --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、965 个 unit tests 和 10 个 package tests；lint 零警告，typecheck、coverage、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 和 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
