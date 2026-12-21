# Tasks

## 1. Extended line geometry

- [x] 1.1 在 `drawings/types.ts` 增加 `extendedLine`，更新 `layoutState.ts` 和 `layoutState.test.ts` 覆盖双锚点 round trip/错误锚点数，运行 `pnpm test layoutState.test.ts`。
- [x] 1.2 在 `drawings/renderer.ts` 将两锚点直线投影到左右 plot edge，在 `drawings/hitTest.ts` 用相同投影命中；更新 renderer/hit tests 覆盖正负斜率、垂直退化和可见命中，运行对应 tests。

## 2. Line menu and chart interaction

- [x] 2.1 在 `icons.tsx` 添加 Extended line glyph 并将其加入 `DrawingToolMenu.tsx`；更新 line menu/LeftToolbar tests 覆盖选项和激活态，运行对应 tests。
- [x] 2.2 在 `TradingChart.tsx` 接入 Extended line 两点击预览/提交和端点/body 编辑；更新 root tests 验证不改视野、Undo/Redo 和品种清理，运行对应 tests。
- [x] 2.3 更新 `layoutState.test.ts` 与 `TradingChart.test.tsx` 验证 Extended line 锚点可保存/恢复，运行对应 tests。

## 3. Documentation and versioning

- [x] 3.1 更新 `README.md` line tool 用法，新增 `.changeset/extended-line-tool.md` minor changeset，运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在本地 Playground 创建 Extended line，验证它从两个锚点向两侧延伸、可编辑并保存/恢复；截图存入本 change 并记录结果。
  - 使用 `Custom memory adapter`，两点击创建 Extended line 1，拖动主体可移动；保存、移除并重载后 Object tree 恢复 Extended line 1。页面刷新回默认 DEMO。截图：`extended-line-playground.png`、`extended-line-moved.png`、`extended-line-layout.png`。两侧 plot-edge 投影方向由 renderer unit tests 验证。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate extended-line-tool --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，并记录结果。
  - `pnpm check` 通过：71 个测试文件、738 个 unit tests 和 10 个 package tests；lint、格式、类型检查、构建与 package checks 全部通过。strict change 校验有效；全量 specs 3/3 通过（有三条既有长文本提示）；`git diff --check` 和 `pnpm format:check` 通过。publint 无阻断问题并建议补 `engines.node`；GitHub Actions 待首次 push 后验证。
