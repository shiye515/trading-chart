# Tasks

## 1. Line style editor component

- [x] 1.1 在 `ui/LineDrawingStyleEditor.tsx` 实现 color 与 0.5–8 px line-width 表单；在 `LineDrawingStyleEditor.test.tsx` 验证初始化、边界/无效值、Save 和 Cancel 行为。

## 2. Object Tree integration

- [x] 2.1 在 `ui/ObjectTreeDialog.tsx` 为受支持的 Line 工具添加 Settings action 和内联样式编辑器；在 `ObjectTreeDialog.test.tsx` 验证线类入口、颜色/线宽更新、焦点恢复及非线类工具不显示该入口。

## 3. Drawing state and history integration

- [x] 3.1 在 `TradingChart.tsx` 添加选中线对象的 style-update callback 并通过 drawing history 保存变更；在 `TradingChart.test.tsx` 验证颜色/宽度重绘、Undo/Redo、锚点与视野不变及 layout save/load。

## 4. Documentation and release note

- [x] 4.1 在 README Drawings 文档说明 Object Tree 中可编辑线对象颜色与线宽，新增 `.changeset/line-drawing-style-editor.md` minor changeset；运行 `pnpm build && pnpm test:package && pnpm format:check`。

## 5. Integration verification

- [x] 5.1 运行 `pnpm check`、`openspec validate line-drawing-style-editor --strict`、同步 main specs 后运行 `openspec validate --specs` 和 `git diff --check`，记录结果。
  - `pnpm check` 通过：107 个 unit test files、1450 个 unit tests、11 个 package tests 均通过；lint、format、typecheck、build、publint 和 attw 通过。`publint` 建议声明 `engines.node`。strict change 校验有效；全量 specs 3/3 通过（7 条既有长 requirement 提示）；`git diff --check` 通过。GitHub Actions 待首次 push 后验证。

## Workflow follow-up

- Archive `line-drawing-style-editor` after implementation and full verification, before creating the next change.
