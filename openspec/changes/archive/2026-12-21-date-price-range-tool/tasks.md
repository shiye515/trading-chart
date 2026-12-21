# Tasks

## 1. Absolute range model

- [x] 1.1 在 `drawings/types.ts` 加入 `datePriceRange`，更新 `layoutState.ts` 与测试覆盖双锚点 round trip 和错误锚点数，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 新建 `drawings/datePriceRange.ts` 计算日期上下界、价格上下界、绝对价格跨度、bars crossed 和 UTC 日期标签；新增单测覆盖倒置锚点、空数据和边界 bars，运行对应 test。

## 2. Rendering and selection

- [x] 2.1 在 `drawings/renderer.ts` 绘制范围框和绝对区间标签；更新 `renderer.test.ts` 覆盖价格/日期标签和锚点矩形，运行对应 tests。
- [x] 2.2 在 `drawings/hitTest.ts` 支持范围内部/边界命中与两个角点手柄；更新 `hitTest.test.ts` 覆盖内部、角点、外部和锁定隐藏行为，运行对应 tests。

## 3. Menu and chart interaction

- [x] 3.1 在 `DrawingToolMenu.tsx` Prediction and measurement group 增加 Date and Price Range；更新菜单和 LeftToolbar tests，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 接入拖动预览、非零尺寸提交和 Stay in drawing mode；更新 root tests 覆盖视野不变、Measure/Price range 对比、编辑和 Undo/Redo，运行对应 tests。
- [x] 3.3 更新布局和 root tests 验证 Date and Price Range 保存/恢复及品种清理，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` measurement tools 用法，新增 `.changeset/date-price-range-tool.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 创建、编辑、布局保存/恢复 Date and Price Range，并确认标签显示绝对边界；截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter`，创建 `Date and Price Range 1` 后可在 Object tree 选择并整体移动；保存、移除、重载后恢复该对象。页面刷新回默认 DEMO。截图：`date-price-range-playground.png`、`date-price-range-moved.png`、`date-price-range-layout.png`。绝对 UTC 日期、price bounds、bars 和 span 标签由 renderer/root tests 验证。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate date-price-range-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：73 个测试文件、754 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
