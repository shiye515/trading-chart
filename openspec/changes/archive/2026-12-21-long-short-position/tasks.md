# Tasks

## 1. Position model and calculations

- [x] 1.1 在 `drawings/types.ts` 加入 `longPosition` 与 `shortPosition` 类型；更新 `layoutState.ts` 识别两个锚点，更新 `layoutState.test.ts` 覆盖 round trip、旧布局和错误锚点数，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 新建 `drawings/positionMetrics.ts` 和测试，计算方向有效性、2R 目标价、风险/目标距离与百分比；覆盖 Long/Short、无效止损和非正目标，运行 `pnpm test positionMetrics.test.ts`。

## 2. Position rendering and selection

- [x] 2.1 在 `drawings/renderer.ts` 绘制目标区、风险区、三条价格线和统计标签；在 `drawings/hitTest.ts` 命中区域并保留两个端点手柄；更新 `renderer.test.ts` 与 `hitTest.test.ts` 覆盖多空几何、标签和选择，运行对应 tests。

## 3. Toolbar and chart interaction

- [x] 3.1 在 `DrawingToolMenu.tsx` 增加 Long position、Short position 项；更新 `DrawingToolMenu.test.tsx` 和 `LeftToolbar.test.tsx` 覆盖菜单与激活态，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 接入拖动预览、止损方向/8px 有效性、2R 目标、Stay in drawing mode 和拖动编辑；更新 root tests 覆盖多空创建、无效选择、视野不变、重复创建/历史和品种清理，运行对应 tests。
- [x] 3.3 在 `layoutState.test.ts` 和 `TradingChart.test.tsx` 验证 Long/Short drawing 与锚点能通过布局保存/恢复，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Long/Short Position 使用说明，新增 `.changeset/long-short-position.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 创建 Long 和 Short，检查风险/目标区与 2R 标签、无效拖动、止损编辑、Undo/Redo 和布局恢复；截图存入本 change 并记录结果。
  - 使用 synthetic DEMO feed 与 `Custom memory adapter`，未写入 localStorage。Long/Short 均出现在 Object tree，错误方向的 Long 拖动未新增对象；编辑止损并执行 Undo/Redo，删除后从内存布局恢复两种仓位。页面已刷新回默认 DEMO。截图：`long-position-playground.png`、`positions-playground.png`、`long-position-edited.png`、`positions-layout.png`。止损标签重算另由 root interaction test 验证。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate long-short-position --strict`；将 delta 同步到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint、格式、typecheck、build 和 package checks 全部通过；71 个测试文件、715 个 unit tests 和 10 个 package tests 通过。strict change 校验有效；全量 specs 3/3 通过（含三条既有长 requirement 文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题，仍建议补 `engines.node`；GitHub Actions 尚待首次 push 后验证。
