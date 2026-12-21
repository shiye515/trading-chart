# Tasks

## 1. Anchored VWAP model and calculation

- [x] 1.1 在 `drawings/types.ts` 加入 `anchoredVwap`；更新 `layoutState.ts` 与 `layoutState.test.ts` 覆盖单锚点 round trip 和错误锚点数，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 新建 `drawings/anchoredVwap.ts` 计算 anchor 之后的 HLC3 累积成交量加权均价并提供最近 bar snapping；单测覆盖典型价格、anchor snapping、正/零/无效 volume、无效 OHLC、anchor 边界和增量 bars，运行对应 test。

## 2. Drawing rendering and selection

- [x] 2.1 在 `drawings/renderer.ts` 绘制 cumulative curve、anchor close handle 与最新 VWAP 标签；更新 `renderer.test.ts` 覆盖曲线点、价格轴映射、标签和无有效权重状态，运行对应 tests。
- [x] 2.2 在 `drawings/hitTest.ts` 命中曲线和单个 bar anchor；更新 `hitTest.test.ts` 覆盖可见 segments、端点、曲线外部、锁定/隐藏状态，运行对应 tests。

## 3. Tool menu and chart interaction

- [x] 3.1 在 `DrawingToolMenu.tsx` Prediction and measurement group 增加 Anchored VWAP 及原创图标；更新 menu/LeftToolbar tests 验证名称与选择回调，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 接入单击创建和按最近 bar 修正锚点的拖动编辑；root tests 覆盖视野不变、价格轴忽略 handle y、时间重定位、Undo/Redo 和曲线更新，运行对应 tests。
- [x] 3.3 更新 layout/root tests 覆盖保存/恢复、数据追加与 interval/session 重算、品种清理，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Anchored VWAP drawing 使用说明，新增 `.changeset/anchored-vwap-drawing.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在 Playground 创建 Anchored VWAP，验证 anchor snapping、最新 value、数据视野变化、编辑、Undo/Redo 和布局恢复；截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter`，在 Playground 创建并保存 `Anchored VWAP 1`；移除后加载布局，Object tree 恢复对象。随后拖动 anchor 后 Undo/Redo 控件状态正确。刷新后回到默认 DEMO。截图：`anchored-vwap-playground.png`、`anchored-vwap-layout.png`、`anchored-vwap-moved.png`。最新标签、anchor snapping、数据追加和成交量公式由 unit/root tests 验证。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate anchored-vwap-drawing --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：75 个测试文件、776 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
