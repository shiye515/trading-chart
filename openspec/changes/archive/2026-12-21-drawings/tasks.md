# Tasks

## 1. 绘图对象和坐标变换

- [x] 1.1 在 `src/components/TradingChart/drawings/types.ts` 定义四种绘图、锚点和状态模型；在 `coordinates.ts` 实现画布到 UTC 时间/原始价格的正逆映射与 OHLC 磁吸。用 `coordinates.test.ts` 验证左右轴、regular/percent/indexed100/log、倒置、DPR 和区间外延拓，运行 `pnpm test drawings/coordinates`。
- [x] 1.2 新建 `drawings/renderer.ts`，将趋势线、水平线、向右射线、矩形、预览、选择手柄绘在主价格窗格并尊重隐藏/锁定状态；renderer 测试覆盖裁剪、主题、价格模式、跨周期时间锚定和指标副图隔离，运行 `pnpm test drawings/renderer`。

## 2. 工具选择和创建

- [x] 2.1 扩展 `ui/LeftToolbar.tsx` 和 `ui/DrawingToolMenu.tsx`，以统一单选菜单提供 Cursor、Trend line、Horizontal line、Ray、Rectangle，并接通 Magnet；测试菜单键盘、当前工具标记、主题、焦点与不可用工具保留，运行 `pnpm test DrawingToolMenu LeftToolbar`。
- [x] 2.2 在 `TradingChart.tsx` 增加实例级绘图 store 与 pointer gesture dispatcher；测试四类对象预览/提交、Escape 取消、不平移时间窗、切换价格模式/周期后位置保持、切换 symbol 后清理，运行 `pnpm test TradingChart`。

## 3. 选择、编辑和对象管理

- [x] 3.1 实现对象端点/主体命中、拖动编辑、Escape 取消选择、Delete 删除；在测试中覆盖锁定不可编辑、隐藏不命中、重叠时端点优先及 PointerCancel，运行 `pnpm test TradingChart`。
- [x] 3.2 扩展 `ui/ObjectTreeDialog.tsx` 以列出绘图并同步选择、锁定、隐藏、删除；启用 Lock all、Hide all 和 Remove all 工具栏动作。测试对象列表顺序、批量切换、清空后空状态和焦点互斥，运行 `pnpm test ObjectTreeDialog LeftToolbar TradingChart`。
- [x] 3.3 在 `styles.ts` 加入对象树行、焦点和选中态样式；绘图手柄、预览和吸附提示由 `drawings/renderer.ts` 使用主题 Canvas 样式绘制。`styles.test.ts` 验证对象树样式选择器，renderer 测试验证 Canvas 状态，运行 `pnpm test styles.test.ts drawings/renderer`。

## 4. 使用说明和验收

- [x] 4.1 更新 `README.md` 说明四种工具、锚点和磁吸行为、实例状态范围及限制，并新增 `.changeset/drawings.md`；运行 `pnpm format:check`。
- [x] 4.2 在 Playground 完成创建/预览/编辑/删除、锁定/隐藏/磁吸、对象树、暗色、log 与左轴对照走查并记录差异。
- [x] 4.3 运行 `openspec validate drawings --strict` 和 `pnpm check`，确认完整质量门禁通过。

### Playground 验收记录

2026-12-15 在本机 Playground 依次绘制 Trend line、Horizontal line、Ray、Rectangle；Object tree 按创建顺序列出 `Trend line 1`、`Horizontal line 2`、`Ray 3`、`Rectangle 4`。Lock all 后四行标为 Locked，Hide all 后标为 Hidden；移除矩形后为 3 个对象，Remove all 后清空且按钮禁用。磁吸模式 aria-pressed 为 true。暗色、对数轴和左侧价格轴联动下重新绘制四种对象；Canvas 在价格窗格测到 429 个接近绘图颜色的像素，控制台异常为 0，文档宽高与视口一致（960×884，无溢出）。

该浏览器空间保持 960×884；设置 Chromium 1920×884 覆盖后仍报告 960×884，这是当前 ego-browser viewport 限制。Canvas 图形通过像素采样确认，对象类型/锁定/隐藏状态通过 DOM 和 Object tree 确认。截图：[暗色、Log、左轴、磁吸与四种图元](</var/folders/2j/gccg08w536l58ypvdpxq5ff00000gn/T/ego-browser-shot-314809.png>)。
