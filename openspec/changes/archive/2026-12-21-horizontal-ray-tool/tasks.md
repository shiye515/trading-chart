# Tasks

## 1. Horizontal Ray model

- [x] 1.1 在 `drawings/types.ts` 增加 `horizontalRay`；更新 `layoutState.ts` 与 `layoutState.test.ts` 覆盖单锚点 round trip 和错误锚点数，运行 `pnpm test layoutState.test.ts`。

## 2. Rendering and hit testing

- [x] 2.1 在 `drawings/renderer.ts` 将 Horizontal Ray 从锚点绘制到价格绘图区右缘；更新 `renderer.test.ts` 验证线段起点、终点、价格和视野不变，运行对应 tests。
- [x] 2.2 在 `drawings/hitTest.ts` 支持射线段与单锚点手柄命中；更新 `hitTest.test.ts` 覆盖线段内部、锚点、左侧外部、锁定和隐藏，运行对应 tests。

## 3. Line menu and chart interaction

- [x] 3.1 在 `DrawingToolMenu.tsx` Trend line tools 增加 Horizontal Ray 和原创图标；更新 menu/LeftToolbar tests 验证名称、激活态和回调，运行对应 tests。
- [x] 3.2 在 `TradingChart.tsx` 接入一击创建、视野不变、Stay in drawing mode 和锚点/主体编辑；root tests 覆盖创建、移动、Undo/Redo 与 Escape 无影响，运行对应 tests。
- [x] 3.3 更新布局和 root tests 覆盖单锚点保存/恢复及品种清理，运行对应 tests。

## 4. Documentation and versioning

- [x] 4.1 更新 `README.md` line tools 用法，新增 `.changeset/horizontal-ray-tool.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在 Playground 创建、编辑并保存/恢复 Horizontal Ray；检查只从锚点向右显示，截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter` 创建 `Horizontal Ray 1`；保存、移除、加载后 Object tree 恢复对象。刷新回默认 DEMO。截图：`horizontal-ray-playground.png`、`horizontal-ray-layout.png`。一锚点编辑/Undo/Redo 由 root interaction test 验证，线段方向由 renderer test 验证。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check` 与 `openspec validate horizontal-ray-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：75 个测试文件、784 个 unit tests 和 10 个 package tests；lint、格式、typecheck、build 与 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
