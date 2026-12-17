# Tasks

## 1. 对话框基座

- [x] 1.1 新建 `src/components/TradingChart/ui/Dialog.tsx` 与 `Dialog.test.tsx`，覆盖 modal ARIA、焦点陷阱、Escape、关闭按钮、触发焦点归还、fullscreen portal。运行 `pnpm test Dialog.test.tsx`。
- [x] 1.2 更新 `styles.ts`，为模态背景、面板标题、页签、表单与窄屏滚动提供主题化样式；`styles.test.ts` 验证关键选择器且运行 `pnpm format:check`。

## 2. 品种搜索

- [x] 2.1 新建 `ui/SymbolSearchDialog.tsx` 与测试，支持输入、异步查询、空状态、过期响应、键盘选择和无 feed 说明；运行 `pnpm test SymbolSearchDialog.test.tsx`。
- [x] 2.2 在 `TopToolbar.tsx` 与 `TradingChart.tsx` 接线，按 feed 属性启用 Symbol search，选择 symbol 后切换数据；`TradingChart.test.tsx` 验证查询、选择、错误隔离、父属性更新及订阅释放，运行 `pnpm test TradingChart.test.tsx`。

## 3. 设置与指标入口

- [x] 3.1 在 `Legend.tsx` 与测试支持隐藏 OHLC、涨跌、volume 区域，验证分别启闭和指针更新不重置选项；运行 `pnpm test Legend.test.tsx`。
- [x] 3.2 新建 `ui/SettingsDialog.tsx` 与测试，提供 Symbol、Status line、Scales、Appearance 四页并接通图例选项、轴状态、主题；验证页签方向键、状态持久、数据与父属性变化，运行 `pnpm test SettingsDialog.test.tsx`。
- [x] 3.3 新建 `ui/IndicatorPickerDialog.tsx` 与测试，搜索空集合并说明当前没有可用指标，不改变图表；运行 `pnpm test IndicatorPickerDialog.test.tsx`。
- [x] 3.4 在 `TopToolbar.tsx` 接通 Settings 与 Indicators，更新 `TradingChart.test.tsx` 的按钮状态断言，验证对话框可访问且同一时刻互斥；运行 `pnpm test TopToolbar.test.tsx TradingChart.test.tsx`。

## 4. 对象树与日期跳转

- [x] 4.1 新建 `ui/ObjectTreeDialog.tsx` 与测试，空列表时显示说明并安全关闭；在 `LeftToolbar.tsx` 启用对象树，运行 `pnpm test ObjectTreeDialog.test.tsx LeftToolbar.test.tsx`。
- [x] 4.2 新建 `ui/GoToDialog.tsx` 与测试，校验 UTC 日期输入、回车提交、取消不产生回调；运行 `pnpm test GoToDialog.test.tsx`。
- [x] 4.3 在 `BottomToolbar.tsx` 与 `TradingChart.tsx` 接通跳转，覆盖已加载数据最近 K 线定位、feed 日期前取、范围取消、周期与时间轴标签，运行 `pnpm test BottomToolbar.test.tsx TradingChart.test.tsx`。

## 5. 文档与验收

- [x] 5.1 在 `README.md` 说明可用对话框、需 feed 的搜索行为、UTC 日期输入及指标/对象树空状态；新增 `.changeset/dialogs.md` 并运行 `pnpm format:check`。
- [x] 5.2 在 playground 完成搜索、四页设置、键盘焦点、空状态和日期跳转走查，记录可见差异。
  - 2026-12-15 在 1920×884 下以离线行情源实测搜索返回 `DEMO` 并选择；Settings 四页均可切换；Status line 隐藏 volume 后关闭再开仍保留；Scales 中选择 log/倒置并显示主题；Escape 关闭并归还到 Settings；Indicators 与 Object tree 显示诚实空状态；Go to 提交前一天 UTC 历史后关闭，视野仍含 650 根。根文档没有滚动溢出。
  - 720×640 下设置面板居中且全可见；390×600 下对话框宽 374、高 584，所有内容在窗口内滚动，document scrollWidth 等于 390。静态数组日期跳转及 feed 历史前取由自动化测试覆盖。
- [x] 5.3 运行 `openspec validate dialogs --strict` 和 `pnpm check`。
