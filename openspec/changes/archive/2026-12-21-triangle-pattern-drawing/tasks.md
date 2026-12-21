# Tasks

## 1. Patterns menu and triangle drawing

- [x] 1.1 更新 `DrawingToolMenu.tsx` 与 `LeftToolbar.tsx` 启用 Patterns/Triangle pattern；在对应菜单与工具栏 tests 验证可选、激活和无 disabled 提示。
- [x] 1.2 在 `drawings/types.ts`、`TradingChart.tsx`、`drawings/renderer.ts` 实现三点击 placement、预览和闭合 outline；在 `TradingChart.test.tsx` 与 renderer tests 验证三次点击完成及绘制路径。
- [x] 1.3 更新 `drawings/hitTest.ts` 与 `hitTest.test.ts` 验证三边命中与三锚点编辑；运行绘图命中测试。

## 2. Persistence and lifecycle

- [x] 2.1 更新 `layoutState.ts`、Object tree 与 layout tests，验证恰好三 anchors、对象标签及布局保存/恢复。
- [x] 2.2 在 `TradingChart.test.tsx` 验证三点击创建、Object tree 与 Undo/Redo；锚点/边选择由 `hitTest.test.ts` 验证，运行 Triangle pattern focused tests。

## 3. Documentation and versioning

- [x] 3.1 更新 README Patterns 工具说明并新增 `.changeset/triangle-pattern-drawing.md` minor changeset；运行 `pnpm format:check`。

## 4. Playground acceptance

- [x] 4.1 在 Playground 通过三次点击创建 Triangle pattern，移动一个锚点、保存并恢复布局；截图存入本 change 并记录结果。
  - 5m DEMO 上三次点击创建 Triangle pattern 1，拖动首锚点，保存为 Triangle QA layout；移除对象后从布局恢复，Object tree 再次显示 Triangle pattern 1，最后返回默认 DEMO。截图：`triangle-created.png`、`triangle-moved.png`、`triangle-restored.png`。
  - 回归确认真实 pointer movement 下前两次点击保持 Undo 禁用，第三次才提交对象。截图：`triangle-regression-before.png`、`triangle-regression-created.png`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check` 与 `openspec validate triangle-pattern-drawing --strict`；同步 delta 到主规范后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：75 个测试文件、955 个 unit tests 和 10 个 package tests；lint 零警告、格式、typecheck、build 与 package checks 全部通过。strict change 校验通过；全量 specs 3/3 通过（5 条既有长文本提示）；`pnpm format:check` 与 `git diff --check` 通过。publint 无阻断问题并建议补充 `engines.node`；GitHub Actions 待首次 push 后验证。
