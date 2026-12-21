# Tasks

## 1. Default geometry and level data

- [x] 1.1 在公开 Advanced Charts demo 中核对 Fib 默认级别、方向、标签和属性入口；截图存为 `openspec/changes/fibonacci-retracement/fib-default-reference.png`，差异写入本 change 的 `design.md`，必要时先更新 `spec.md`。
  - Accessibility tree 确认独立 `Fib retracement` 按钮和 `Gann and Fibonacci tools` 菜单；AAPL demo 返回 O/H/L/C=`∅`，因此画布级默认线和对象属性对话框不可读。官方支持指南确认双锚点、24 个级别及常用关键比例；完整 v32 可见预设仍记为未核实，按 common preset 起步。
- [x] 1.2 在 `drawings/types.ts` 与新建 `drawings/fibonacci.ts` 定义 Fib 类型、24 级上限、默认预设和线性/对数级别计算；新建 `drawings/fibonacci.test.ts` 覆盖端点、常用系数、外推和非法值，运行 `pnpm test drawings/fibonacci.test.ts`。
- [x] 1.3 在 `layoutState.ts` 扩展 Fib level 配置校验与序列化；更新 `layoutState.test.ts` 覆盖 24 级往返、缺省配置和无效配置拒绝，运行 `pnpm test layoutState.test.ts`。

## 2. Rendering and hit testing

- [x] 2.1 在 `drawings/renderer.ts` 绘制 Fib 预览、可见水平级别、比例/价格标签和每级颜色；更新 `drawings/renderer.test.ts` 覆盖线性/对数坐标、锚点时间范围、隐藏级别及裁剪，运行 `pnpm test drawings/renderer.test.ts`。
- [x] 2.2 在 `drawings/hitTest.ts` 命中可见级别线和两个锚点手柄，并保持锁定/隐藏规则；更新 `drawings/hitTest.test.ts` 覆盖端点优先、级别线选中和隐藏级别不命中，运行 `pnpm test drawings/hitTest.test.ts`。

## 3. Tool activation and chart interactions

- [x] 3.1 在 `ui/LeftToolbar.tsx` 启用 Fibonacci retracement 直接按钮；更新 `LeftToolbar.test.tsx` 验证可用、激活态及其余未实现工具仍禁用，运行 `pnpm test LeftToolbar.test.tsx`。
- [x] 3.2 在 `TradingChart.tsx` 接入两锚点预览/提交、Escape 取消、级别线选择、锚点/主体拖动及锁定/隐藏行为；更新 `TradingChart.test.tsx` 验证创建、价格轴模式变化、对象管理和触屏竖向移动保留时间锚点，运行 `pnpm test TradingChart.test.tsx`。

## 4. Level editor and Object Tree

- [x] 4.1 新建 `ui/FibonacciLevelEditor.tsx` 与测试，实现最多 24 级的增删、系数、显隐、标签、颜色编辑和恢复默认；更新 `styles.ts`/`styles.test.ts`，运行 `pnpm test FibonacciLevelEditor.test.tsx styles.test.ts`。
- [x] 4.2 在 `ui/ObjectTreeDialog.tsx` 和 `TradingChart.tsx` 为 Fib 对象接入 Settings 与 inline editor 区域/状态更新；更新 `ObjectTreeDialog.test.tsx` 验证对象隔离、保存/取消、键盘可达性和焦点，运行 `pnpm test ObjectTreeDialog.test.tsx FibonacciLevelEditor.test.tsx`。

## 5. Quick Search, docs and acceptance

- [x] 5.1 在 `quickSearchCommands.ts` 加入 Fibonacci retracement 命令与 `fib` 别名；更新已有 `quickSearchCommands.test.ts` 和 `QuickSearchDialog.test.tsx`，并扩展 `TradingChart.test.tsx` 验证搜索、选择模式切换和不立即创建对象，运行 `pnpm test quickSearchCommands.test.ts QuickSearchDialog.test.tsx TradingChart.test.tsx`。
- [x] 5.2 更新 `README.md` 绘图说明并新增 `.changeset/fibonacci-retracement.md` minor changeset；运行 `pnpm format:check`。
- [x] 5.3 使用已运行的本地 `pnpm playground` 离线 DEMO 验收 Fib 默认绘制、24 级编辑/恢复默认、显隐/颜色/标签、线性与 log 模式、命中/拖动、Quick Search 和布局保存/加载；截图存入本 change 并记录结果。
  - Reused `http://localhost:5174/` and the custom in-memory layout adapter. Verified 7 default levels, Add disabled at 24, restore to 7, persisted coefficient/label/visibility/color, save/load round-trip, log toggle, Quick Search selection without creating another object, and touch double-tap vertical movement (level row 339→371 px; horizontal span 191–423 px unchanged). Deleted the temporary layout and cleared the drawing afterward. Screenshots: `fib-default.png`, `fib-level-editor.png`, `fib-levels-24.png`, `fib-levels-defaults.png`, `fib-level-editor-custom.png`, `fib-layout-roundtrip.png`, `fib-log-scale.png`, `fib-quick-search.png`, `fib-touch-move.png`.

## 6. Integration verification

- [x] 6.1 运行 `pnpm check`、`openspec validate fibonacci-retracement --strict` 与 `openspec validate --specs`，并将结果记录在本文件。
  - `pnpm check` 通过：lint 无 warning/error、格式和 typecheck 通过，62 个测试文件/616 个单测通过，build 与 10 个 package tests 通过；publint/attw 无问题（publint 仅建议补 Node engines 字段）。严格 change 校验有效；全量 specs 3/3 通过，`requirements[15]` 和 `[27]` 有两条非阻断的长文本提示。`git diff --check` 通过。
