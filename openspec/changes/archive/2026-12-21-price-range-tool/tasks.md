# Tasks

## 1. Persistent range data model

- [x] 1.1 在 `drawings/types.ts` 加入 `priceRange` drawing type；更新 `layoutState.ts` 接受两个锚点并拒绝错误内容，更新 `layoutState.test.ts` 覆盖 round trip、旧布局和错误锚点数，运行 `pnpm test layoutState.test.ts`。

## 2. Range rendering and hit testing

- [x] 2.1 在 `drawings/renderer.ts` 使用 `measureRange` 与 `formatMeasurementLabel` 绘制半透明量程框和统计标签，在 `drawings/hitTest.ts` 支持框体命中拖动；更新 `renderer.test.ts`、`hitTest.test.ts` 覆盖正/负变化、标签数据、裁切与 body hit，运行对应 tests。

## 3. Toolbar and chart interaction

- [x] 3.1 将 `DrawingToolMenu` 扩展为 Prediction and measurement tools group 并启用 `LeftToolbar.tsx` 入口；更新 `DrawingToolMenu.test.tsx`、`LeftToolbar.test.tsx` 覆盖 Price range 菜单和激活态，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 接入 Price range 拖动预览、8px 最小尺寸、持久化提交、Stay in drawing mode 和视野不变；更新 root tests 覆盖统计、拖动/改点、Measure 区分、Undo/Redo、布局恢复和品种清理，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Price range 用法，新增 `.changeset/price-range-tool.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 拖动创建 Price range，验证统计标签、移动/改点和布局恢复；检查临时 Measure 仍不保存，截图存入本 change 并记录结果。
  - 使用 24x7 synthetic feed 与 `Custom memory adapter`，未写入 localStorage。Price range 产生统计标签和 Object tree 对象，可拖动，能随内存布局保存；保存时显示临时 Measure，但删除量程后重载只恢复 Price range，不恢复 Measure；页面刷新回默认 DEMO。截图：`price-range-playground.png`、`price-range-moved.png`、`price-range-layout.png`。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate price-range-tool --strict`；将 delta 同步到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 0 warning/error、格式/typecheck/build 通过，70 个测试文件、705 个单测和 10 个 package tests 通过；publint/attw 无阻断问题（publint 建议补 `engines.node`）。strict change 校验有效；全量 specs 3/3 通过，另有三条非阻断长文本提示；`git diff --check` 和 `pnpm format:check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
