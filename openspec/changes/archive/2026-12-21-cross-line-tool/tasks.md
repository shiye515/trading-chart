# Tasks

## 1. Cross line model and geometry

- [x] 1.1 在 `drawings/types.ts` 加入 `crossLine`，更新 `layoutState.ts` 单锚点验证和 `layoutState.test.ts` round trip/锚点数测试，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 在 `drawings/renderer.ts` 绘制交叉的全宽/全高 guide，在 `drawings/hitTest.ts` 令两臂选择同一对象并优先中心手柄；更新 `renderer.test.ts`、`hitTest.test.ts` 覆盖两臂和锚点，运行对应 tests。

## 2. Line menu and chart interaction

- [x] 2.1 在 `icons.tsx` 增加 Cross line glyph 并加入 `DrawingToolMenu.tsx`；更新 `DrawingToolMenu.test.tsx` 和 `LeftToolbar.test.tsx` 覆盖可用与激活，运行对应 tests。
- [x] 2.2 在 `TradingChart.tsx` 接入一键创建和点击预览取消；更新 `TradingChart.test.tsx` 覆盖两臂绘制、保持视野、移动锚点、Undo/Redo 和品种清理，运行 root tests。
- [x] 2.3 更新 `layoutState.test.ts` 和 `TradingChart.test.tsx` 验证 Cross line 单锚点布局保存/恢复，运行对应 tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` line drawings 说明，新增 `.changeset/cross-line-tool.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在本地 Playground 一键创建 Cross line，验证时间/价格交点、移动、布局恢复和 Undo/Redo；截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter`。单击后 Object tree 显示 Cross line 1；移动交点后该对象仍保持为一项；保存、删除、重载后交叉线恢复；Undo 后对象树为空，Redo 后恢复 Cross line 1。页面已刷新回默认 DEMO。截图：`cross-line-playground.png`、`cross-line-moved.png`、`cross-line-layout.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate cross-line-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：71 个测试文件、732 个 unit tests 和 10 个 package tests；lint、格式、类型检查、构建和 package checks 通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 与 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
