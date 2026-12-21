# Tasks

## 1. Parallel Channel model and geometry

- [x] 1.1 在 `drawings/types.ts` 加入 `parallelChannel`；`layoutState.ts` 校验三锚点；`layoutState.test.ts` 覆盖 round trip 与锚点数错误，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 新建 `drawings/parallelChannel.ts` 计算基线、平行边界、中心线和带状区域；单测覆盖正负 offset、水平/垂直/斜向基线与退化情况，运行 `pnpm test parallelChannel.test.ts`。

## 2. Rendering and hit testing

- [x] 2.1 在 `drawings/renderer.ts` 绘制带状区域、双边界及中心线，更新 `renderer.test.ts` 验证三锚点几何和颜色，运行 `pnpm test drawings/renderer.test.ts`。
- [x] 2.2 在 `drawings/hitTest.ts` 让带状区域与线条命中同一对象；更新 `hitTest.test.ts` 覆盖区域、边界、外部和三锚点手柄，运行 `pnpm test drawings/hitTest.test.ts`。

## 3. Geometric shapes interaction

- [x] 3.1 在 `DrawingToolMenu.tsx` 加入 Parallel Channel 菜单项；更新菜单和 LeftToolbar tests，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 增加三次点击创建流程：首两点基线，第三点定宽；支持每阶段预览和 Escape 取消；更新 root tests 覆盖创建、取消、视野不变及 Anchor 3 宽度编辑，运行对应 tests。
- [x] 3.3 更新 `TradingChart.test.tsx` 覆盖 body move、Undo/Redo、品种清理和布局保存/恢复，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` Parallel Channel 用法，新增 `.changeset/parallel-channel-tool.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地 Playground 创建、改宽度、移动及保存/恢复 Parallel Channel；截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter`，三次点击创建 Parallel channel 1 并捕获预览/完成截图；整体拖动后保存、删除、重载后恢复。页面刷新回默认 DEMO。截图：`parallel-channel-preview.png`、`parallel-channel-playground.png`、`parallel-channel-moved.png`、`parallel-channel-layout.png`。第三锚点宽度编辑由 root interaction test 验证。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate parallel-channel-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：72 个测试文件、746 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
