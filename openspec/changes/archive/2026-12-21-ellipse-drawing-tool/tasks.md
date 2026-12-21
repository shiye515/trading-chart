# Tasks

## 1. Ellipse model and rendering

- [x] 1.1 在 `drawings/types.ts` 增加 `ellipse`，更新 `layoutState.ts` 与 `layoutState.test.ts` 覆盖双锚点 round trip 和错误锚点数，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 在 `drawings/renderer.ts` 增加两角椭圆预览/描边；为 `src/test/fake2d.ts` 记录 Canvas ellipse 调用；更新 `renderer.test.ts` 验证中心和半径，运行对应 tests。
- [x] 1.3 在 `drawings/hitTest.ts` 实现椭圆内部/轮廓命中；更新 `hitTest.test.ts` 覆盖椭圆内部、轮廓容差、外部和两端点，运行对应 tests。

## 2. Geometric shapes and chart interaction

- [x] 2.1 在 `DrawingToolMenu.tsx` 增加 Ellipse 菜单项；更新 `DrawingToolMenu.test.tsx` 和 `LeftToolbar.test.tsx` 验证菜单和激活态，运行对应 tests。
- [x] 2.2 在 `TradingChart.tsx` 接入 Ellipse 拖动预览/提交；更新 `TradingChart.test.tsx` 覆盖不改变视野、点击不提交、移动/改点、Undo/Redo 和品种清理，运行对应 root tests。
- [x] 2.3 更新 `layoutState.test.ts` 与 `TradingChart.test.tsx` 验证 Ellipse 类型及锚点可保存/恢复，运行对应 tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` Geometric shapes/Ellipse 用法，新增 `.changeset/ellipse-drawing-tool.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在本地 Playground 创建、移动、改点并保存/恢复 Ellipse；截图存入本 change 并记录验收结果。
  - 使用 `Custom memory adapter`，未写入 localStorage。单击 Ellipse 不创建对象且 Undo 保持禁用；拖动创建后 Object tree 显示 Ellipse 1，可移动并改角点；保存、移除、重载布局后恢复 Ellipse 1。页面已刷新回默认 DEMO。截图：`ellipse-playground.png`、`ellipse-moved.png`、`ellipse-edited.png`、`ellipse-layout.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate ellipse-drawing-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并将结果记录在本文件。
  - `pnpm check` 通过：lint、格式、typecheck、build 与 package checks 通过；71 个测试文件、720 个 unit tests 和 10 个 package tests 通过。strict change 校验有效；全量 specs 3/3 通过（另有三条既有长 requirement 文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题，建议后续为 package 增加 `engines.node`；GitHub Actions 须在首次 push 后验证。
