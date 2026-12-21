# Tasks

## 1. One-anchor Vertical line

- [x] 1.1 在 `drawings/types.ts` 增加 `verticalLine`，更新 `layoutState.ts` 按单锚点校验并扩展 `layoutState.test.ts` round trip/锚点数测试，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 在 `drawings/renderer.ts` 绘制全高 Vertical line，并在 `drawings/hitTest.ts` 命中整条线/中心手柄；更新 `renderer.test.ts` 和 `hitTest.test.ts` 覆盖渲染、时间位置和命中，运行对应 tests。

## 2. Line menu and chart interaction

- [x] 2.1 在 `icons.tsx` 增加 Vertical line glyph 并将其加入 `DrawingToolMenu.tsx` 的线型菜单；更新 `DrawingToolMenu.test.tsx` 和 `LeftToolbar.test.tsx`，运行对应 tests。
- [x] 2.2 在 `TradingChart.tsx` 将 Vertical line 接为单击提交，编辑仅更新 UTC 时间；更新 root tests 覆盖创建、保持视野、移动、Undo/Redo 和品种清理，运行对应 tests。
- [x] 2.3 更新 `layoutState.test.ts` 和 `TradingChart.test.tsx` 验证单锚点 Vertical line 布局保存/恢复，运行对应 tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` line drawings 用法，新增 `.changeset/vertical-line-tool.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在本地 Playground 创建 Vertical line，验证它跨越价格绘图区、可移动且在价格轴模式变化后保持 UTC 时间；检查布局恢复并截图存入本 change。
  - 使用 `Custom memory adapter`，一次点击创建 `Vertical line 1` 并返回 Cursor；对象跨越价格区，水平拖动后 Undo/Redo 可恢复；切换到百分比价格轴后仍保留其 UTC 锚定。保存、删除和重载后对象恢复；页面刷新回默认 DEMO。截图：`vertical-line-playground.png`、`vertical-line-moved.png`、`vertical-line-layout.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate vertical-line-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：71 个测试文件、726 个 unit tests 和 10 个 package tests；lint、格式、类型检查、构建和包检查通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 尚待首次 push 后验证。
