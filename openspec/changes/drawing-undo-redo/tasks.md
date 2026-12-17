# Tasks

## 1. History model

- [x] 1.1 新建 `drawings/history.ts` 定义绘图快照、50 项容量、记录/撤销/重做与 Redo 分支清理；新建 `drawings/history.test.ts` 覆盖空栈、往返、分支和容量，运行 `pnpm test drawings/history.test.ts`。

## 2. Chart state integration

- [x] 2.1 在 `TradingChart.tsx` 接入绘图对象历史并在 `ui/TopToolbar.tsx` 连通 Undo/Redo 按钮：创建、删除、清除全部、单对象锁定/隐藏、Fib 级别保存各记一步；撤销/重做只恢复绘图快照和 selection。更新 `TradingChart.test.tsx` 与 `ui/TopToolbar.test.tsx` 覆盖对象变更、按钮状态与视野保留，运行 `pnpm test TradingChart.test.tsx TopToolbar.test.tsx`。
- [x] 2.2 将锚点和主体拖动合并为一次历史记录，并确保选择、工具切换、预览和未移动的指针事件不记历史；来源切换与 layout restore 清空历史。更新 `TradingChart.test.tsx` 覆盖多次 move 仅撤销一步、品种切换和布局加载边界，运行 `pnpm test TradingChart.test.tsx`。

## 3. Keyboard shortcuts

- [x] 3.1 在 `TradingChart.tsx` 接入 `Ctrl/Cmd+Z`、平台 Redo 快捷键，并忽略模态对话框和可编辑控件中的输入；更新 `TradingChart.test.tsx` 覆盖快捷键与输入保护，运行 `pnpm test TradingChart.test.tsx`。

## 4. Documentation and package versioning

- [x] 4.1 更新 `README.md` 绘图说明，记录可撤销操作、拖动合并、50 步限制与快捷键；新增 `.changeset/drawing-undo-redo.md` minor changeset，运行 `pnpm format:check`。

## 5. Playground acceptance

- [x] 5.1 在本地离线 Playground 验收绘图创建、移动、删除、Fib 设置的 Undo/Redo、Redo 分支清理、50 步边界和快捷键；截图存入本 change 并记录结果。
  - 使用 `http://localhost:5174/` 和 custom in-memory layout adapter。键盘 Undo/Redo、Undo 后新建对象清空 Redo、Fib 级别 `0→0.5→Undo 0→Redo 0.5` 均通过。创建 51 条水平线后连续 Undo 50 次，树中保留 1 条且 Undo disabled；临时绘图已清除。截图：`undo-redo-branch.png`、`history-51-objects.png`、`history-50-limit.png`、`fib-level-undo-redo.png`。

## 6. Integration verification

- [x] 6.1 运行 `pnpm check`、`openspec validate drawing-undo-redo --strict` 与 `openspec validate --specs`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 无 warning/error，格式/typecheck/build 通过，63 个测试文件、625 个单测及 10 个 package tests 通过；publint/attw 无问题（publint 仅建议补 `engines.node`）。严格 change 校验有效，全量 specs 3/3 通过；`requirements[15]`、`[27]` 有两条非阻断长文本提示。`git diff --check` 通过。GitHub Actions 尚未首次运行，须在首次 push 后确认。
