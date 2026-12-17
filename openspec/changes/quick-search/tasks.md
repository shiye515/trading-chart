# Tasks

## 1. Search catalog and settings routing

- [x] 1.1 新建 `src/components/TradingChart/quickSearchCommands.ts`：定义 Drawings/UI settings/Functions 命令、别名和可用条件；包含现有绘图工具、对话框与图表操作，不加入未实现项。新建 `quickSearchCommands.test.ts` 覆盖分组、别名过滤、空结果与可用性，运行 `pnpm test quickSearchCommands.test.ts`。
- [x] 1.2 更新 `SettingsDialog.tsx` 和 `SettingsDialog.test.tsx`，允许内部调用方打开指定的 Symbol、Status line、Scales 或 Appearance 标签；验证直接打开设置的默认标签及 Quick Search 指定标签行为，运行 `pnpm test SettingsDialog.test.tsx`。

## 2. Quick Search dialog and dispatch

- [x] 2.1 新建 `QuickSearchDialog.tsx`，更新 `Dialog.tsx` 的显式 autoFocus 优先级，并在 `styles.ts` 添加命令分组和活动结果样式；`QuickSearchDialog.test.tsx`、`Dialog.test.tsx` 与 `styles.test.ts` 覆盖过滤、键盘、焦点和样式，运行 `pnpm test QuickSearchDialog.test.tsx Dialog.test.tsx styles.test.ts`。
- [x] 2.2 更新 `TopToolbar.tsx`、`TradingChart.tsx` 与 `ChartDialogId`：启用 Quick search 按钮、Ctrl+K/Meta+K（忽略编辑控件）、return-focus 和单对话框切换；`TradingChart.test.tsx` 与 `TopToolbar.test.tsx` 覆盖按钮、快捷键、不触发 Datafeed 搜索与 Escape，分别运行 `pnpm test TradingChart.test.tsx` 和 `pnpm test TopToolbar.test.tsx`。
- [x] 2.3 接入 Quick Search action dispatch：Ray 切换绘图模式但不创建对象，Go to date 打开已有对话框，Appearance 打开对应设置标签；动态移除不可用命令。用 `TradingChart.test.tsx` 覆盖选择路由和图表状态，运行 `pnpm test TradingChart.test.tsx`。

## 3. Playground and documentation

- [x] 3.1 在 `playground/main.tsx` 确认默认 24x7 fixture 使用离线 `createSyntheticDatafeed()`；在 `README.md` 说明命令分类、键盘快捷键与 Symbol search 的边界；新增 `.changeset/quick-search.md` minor changeset，运行 `pnpm format:check`。
- [x] 3.2 在 1920×884 Playground 手动验证工具栏/快捷键打开、搜索三类结果、选择操作、Escape/焦点恢复及无 Datafeed 搜索；记录截图、结果和偏差。
  - p1（1920×884、DPR 1）确认 Drawings/UI settings/Functions 三组均有当前可用命令；Ray 切换工具但未创建对象，Object tree 仍为空；Go to date 打开原有对话框；Appearance 打开 Chart settings 对应标签。Static bars（无 Datafeed）下搜索 `ACME` 显示无匹配命令。
  - 首次实测发现 StrictMode effect cleanup 会把焦点留在触发按钮；修正 Dialog 清理并增加明确的输入框焦点处理后，刷新页面真实复验通过：点击与 `ControlOrMeta+K` 均聚焦搜索框，Escape 返回触发按钮。单测、typecheck 与 lint 通过。
  - 截图：`quick-search-menu-1920x884.png`、`quick-search-appearance-1920x884.png`、`quick-search-focus-1920x884.png`。p1 已保留并交还用户。

## 4. Integration verification

- [x] 4.1 运行 `pnpm check`、`openspec validate quick-search --strict` 与 `openspec validate --specs`，并将结果记录在本文件。
  - `pnpm check` 通过：57 个 unit test files、579 个 unit tests、10 个 package tests，以及 lint、format、typecheck、coverage、build 和 package checks 均通过。`openspec validate quick-search --strict` 通过；`openspec validate --specs` 3/3 通过。
