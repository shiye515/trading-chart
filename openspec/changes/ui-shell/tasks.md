# Tasks

## 1. 主题令牌与样式基座

- [x] 1.1 新建 `src/components/TradingChart/theme.ts`：`ChartTheme` 类型（背景、文字、网格、涨跌、成交量、十字光标、坐标轴文字、字体）、`lightTheme`、`darkTheme` 与 `themeVariables(theme)`（输出 `--tc-*` 变量）；把 `defaults.ts` 中的颜色迁入，`defaults.ts` 只保留布局常量，暗色中未实测的取值在注释中标明"估计"。验证：`pnpm typecheck` 通过。
- [x] 1.2 新建 `src/components/TradingChart/theme.test.ts`：两套主题的键集合一致；`themeVariables` 覆盖全部令牌且变量名以 `--tc-` 开头；两套主题的背景与文字和 design 中的实测值一致。验证：`pnpm test -- theme`。
- [x] 1.3 修改 `renderer.ts`：`renderMain` / `renderOverlay` 的输入增加 `theme: ChartTheme`，移除对 `CHART_DEFAULTS` 中颜色的引用；`renderer.test.ts` 改用 `lightTheme`，并新增用例——传入 `darkTheme` 时背景以暗色填充、蜡烛颜色来自主题。验证：`pnpm test -- renderer`。
- [x] 1.4 新建 `src/components/TradingChart/styles.ts`：外壳样式表文本（根布局、工具栏、按钮状态、提示、菜单、图例、`:fullscreen`）与幂等的 `ensureStyles()`；`styles.test.ts` 验证样式表注入 `document.head`、重复调用只有一份、包含关键选择器。验证：`pnpm test -- styles`。
- [x] 1.5 修改 `TradingChart.tsx`：用 `useInsertionEffect(ensureStyles, [])` 注入样式，根元素带主题修饰类与内联变量，新增 `theme` 属性（默认 `light`），绘制循环读取主题令牌；`TradingChart.test.tsx` 新增用例——根元素类名与 `style` 上的变量、两个实例只有一份样式表、主题切换后修饰类与背景填充变化且视野保持。验证：`pnpm test -- TradingChart`。

## 2. 周期、内置数据与默认视野

- [x] 2.1 新建 `src/components/TradingChart/intervals.ts`：`Interval` 类型与 16 个周期、三组分组（Minutes / Hours / Days）、完整标签、`addIntervals(time, interval, count)`（月及以上按日历月步进，UTC）、`intervalDurationMs`，以及范围标签表 `RANGE_TABS`（标签、周期、时长、提示文字）。验证：`pnpm typecheck` 通过。
- [x] 2.2 新建 `src/components/TradingChart/intervals.test.ts`：16 个 id 无重复且分组为 6 / 4 / 6；完整标签与 spec 列表一致；范围标签表与 spec 表格逐行一致；`addIntervals` 的月步进（1 月 31 日加一个月落在 2 月的最后一天）与 `1D`、`1W` 的毫秒步进。验证：`pnpm test -- intervals`。
- [x] 2.3 修改 `synthetic.ts`：`createSyntheticBars(interval)`，随机种子由周期 id 派生，单根波动率按 √(时长 / 1 小时) 缩放，长度取 6000 根与 20 年中较短者；更新 `synthetic.test.ts`——同一周期两次生成结果相同、不同周期的序列不同、时间严格递增且相邻间隔等于周期、`1m` 为 6000 根、`12M` 为 20 根。验证：`pnpm test -- synthetic`。
- [x] 2.4 在 `model.ts` 增加 `fitLastBars(count, bounds)`、`visibleTimeRange(bars, viewport, plotWidth)`、`viewportForTimeRange(bars, from, to, bounds)`（覆盖不足时返回 `null`）；`model.test.ts` 增加——650 根的默认视口、时间窗口往返后还原出同样的首尾 K 线、覆盖不足时返回 `null`。验证：`pnpm test -- model`。
- [x] 2.5 新建 `src/components/TradingChart/format.ts`：`formatCompact`（K / M / B，两位小数）与 `formatChange`（带符号的涨跌额与百分比）；`format.test.ts` 覆盖 118230 → `118.23K`、1500000 → `1.50M`、正负号与百分比。验证：`pnpm test -- format`。
- [x] 2.6 修改 `TradingChart.tsx`：未传 `data` 时按当前周期生成内置序列；首次显示与 `data` 变化时使用 `fitLastBars(650, bounds)`；周期变化时经 `visibleTimeRange` → `viewportForTimeRange` 还原视野，返回 `null` 则回到默认视野；双击复位到默认视野。`TradingChart.test.tsx` 新增用例（通过记录型假 canvas 统计绘制的蜡烛数）——1000 根数据只绘制末尾 650 根、`1h` → `15m` 后可见时间段不变、`1D` 切到 `1h` 覆盖不足时回到默认视野、双击后恢复默认视野。验证：`pnpm test -- TradingChart`。

## 3. 外壳基础组件

- [x] 3.1 新建 `src/components/TradingChart/icons.tsx`：外壳用到的全部自绘图标（品种搜索、对比、蜡烛、指标、模板、撤销、重做、保存、布局、搜索、设置、进入与退出全屏、快照、光标、趋势线、斐波那契、形态、预测、几何、标注、图标、测量、放大、磁吸、保持绘图、锁、隐藏、删除、对象树、跳转、展开与收起），统一 28×28、`currentColor` 描边。验证：`pnpm typecheck` 与 `pnpm lint` 通过。
- [x] 3.2 新建 `src/components/TradingChart/ui/ToolbarButton.tsx`：`label`（提示文字与 `aria-label`）、`icon`、`text`、`disabled`（`aria-disabled` + `tabIndex={-1}` + 忽略点击）、`active`（`aria-pressed`）；`ToolbarButton.test.tsx`——`data-tooltip` 与 `aria-label` 一致、不可用时不触发回调且 `tabIndex` 为 -1、激活时 `aria-pressed="true"`。验证：`pnpm test -- ToolbarButton`。
- [x] 3.3 新建 `src/components/TradingChart/ui/Menu.tsx`：门户到 `document.body`、`position: fixed`、按触发控件矩形定位与翻转、视口内收、外部点击与窗口尺寸变化时关闭、键盘（↑ ↓ Home End Enter 空格 Escape）与焦点管理、`menu` / `group` / `menuitem` / `menuitemradio` 角色。`Menu.test.tsx` 覆盖以上每一条（翻转用 mock 的触发控件矩形与 `innerHeight`）。验证：`pnpm test -- Menu`。
- [x] 3.4 新建 `src/components/TradingChart/ui/IntervalMenu.tsx`：周期触发按钮（显示短标签、`aria-haspopup`、`aria-expanded`）与 16 项单选菜单，对外提供 `onSelect`；`IntervalMenu.test.tsx`——16 项分三组、当前项 `aria-checked="true"`、选择后回调收到对应 id 且菜单关闭、不可用时不打开。验证：`pnpm test -- IntervalMenu`。

## 4. 工具栏与图例

- [x] 4.1 新建 `src/components/TradingChart/useFullscreen.ts` 与 `useFullscreen.test.ts`：进入与退出全屏、监听 `fullscreenchange`、`document.fullscreenEnabled` 不为 `true` 时报告不可用；用 mock 验证未进入、已进入、不支持三种状态。验证：`pnpm test -- useFullscreen`。
- [x] 4.2 新建 `src/components/TradingChart/ui/TopToolbar.tsx`：按 spec 顺序渲染 14 个按钮（左 8、右 6），周期用 `IntervalMenu`，全屏用 `useFullscreen`，其余不可用；`TopToolbar.test.tsx`——按钮顺序与名称、显示品种代码、不可用控件的 `aria-disabled`、全屏提示随状态在 `Enter full screen` 与 `Exit full screen` 之间切换。验证：`pnpm test -- TopToolbar`。
- [x] 4.3 新建 `src/components/TradingChart/ui/LeftToolbar.tsx`：16 个按钮按四组排列、对象树置底、组间分隔线，以及收起与展开按钮；`LeftToolbar.test.tsx`——顺序、全部不可用、收起后不渲染工具栏且展开按钮可用。验证：`pnpm test -- LeftToolbar`。
- [x] 4.4 新建 `src/components/TradingChart/ui/BottomToolbar.tsx`：7 个范围标签、跳转、时区、交易时段、分隔线、百分比、对数、自动缩放；`BottomToolbar.test.tsx`——顺序、`1d` 的提示为 `1 day in 1 minute intervals`、自动缩放 `aria-pressed="true"` 且不可用、高亮标签、不可用时不触发回调。验证：`pnpm test -- BottomToolbar`。
- [x] 4.5 新建 `src/components/TradingChart/ui/Legend.tsx`：标题行（首字母标识、名称、周期按钮、来源）、OHLC 与涨跌、成交量行，并提供给引擎调用的更新句柄 `update(bar, previousClose)`；`Legend.test.tsx`——三根 K 线时默认显示第三根、更新后显示指定 K 线、涨跌相对前一根收盘价、上涨与下跌着色、周期文字与传入周期一致。验证：`pnpm test -- Legend`。

## 5. 组装外壳

- [x] 5.1 重构 `TradingChart.tsx` 为外壳：根元素 `role="group"`（可访问名称含品种代码）与网格布局，绘图区 `role="img"`（`aria-label` 含品种、周期、K 线数量）内含两块 canvas 与图例；`ResizeObserver` 改为观察绘图区；新增属性 `symbol`、`symbolDescription`、`exchange`、`defaultInterval`、`interval`、`onIntervalChange`；周期类控件按"自管数据或受控周期"决定可用性；范围标签在自管数据时按表中时长设置视野并高亮，平移或缩放后取消高亮；绘制循环更新图例；接入左侧工具栏的收起状态。验证：`pnpm typecheck` 通过。
- [x] 5.2 更新 `TradingChart.test.tsx` 覆盖外壳行为：类名与追加类名、四个区域的布局顺序、绘图区 `aria-label`、所有按钮都有 `aria-label`、内置数据随周期变化、仅传 `data` 时周期控件不可用、受控周期调用 `onIntervalChange` 且标签不变、键盘（Enter → ↓ → Enter）选择周期、图例周期联动、图例跟随指针且离开后回到最后一根、`1d` 标签切换到 `1m` 并高亮、拖拽后取消高亮、`data` 变化回到默认视野、收起工具栏后绘图区变宽、点击不可用控件后状态不变。验证：`pnpm test -- TradingChart`。
- [x] 5.3 在 `src/components/TradingChart/index.ts` 与 `src/index.ts` 导出类型 `Interval`；`src/index.test.ts` 增加断言——运行时导出仍恰为 `Hello` 与 `TradingChart`。验证：`pnpm test`。

## 6. Playground 与文档

- [x] 6.1 更新 `playground/main.tsx` 与 `playground/index.html`：图表铺满视口，页面提供明暗主题切换。验证：`pnpm playground` 启动后页面加载无控制台错误。
- [x] 6.2 在 1920×884 视口下用浏览器实测：明暗两套截图与 demo 截图对照（顶栏 38px、左栏 52px、底栏、4px 间隙、配色）；悬停底与提示延迟；周期菜单的展开、键盘操作与翻转；范围标签；全屏进入、按 Esc 退出后按钮恢复；工具栏收起与展开。把实测结论与偏差记录在本条目下方。
  - 2026-12-14，Ego Lite 本地实测。顶栏 38px、左栏 52px、底栏含边框 39px，绘图区从 (56, 42) 起，间隙 4px。修复收起按钮占位、底栏横跨左栏、最新价与刻度重叠。明暗截图与参考页对照，主要差异是合成序列、成交量分布、禁用按钮透明度、自绘图标与演示页切换按钮位置。
  - 明色悬停底 rgb(242, 242, 242)，提示延迟 0.3s。菜单 16 项，顶端 y=40，向下键及回车从 1h 切到 2h。临时将触发控件移至 y=765，菜单向上翻转至下沿 y=763。1d 切至 1m 并高亮。收起及展开时绘图区宽度为 1920 和 1864。页面加载无控制台错误。
  - 初次 agent 浏览器点击触发 `fullscreenerror`，未能由代理验证原生全屏；已修复退出时多发一次进入请求的问题，进入、退出、系统事件及拒绝请求有单元测试。
  - 2026-12-16 用户确认已在 p1 完成实际全屏进入与 Esc 退出走查并交还页面；没有报告失败或偏差，按用户手动验收结果登记本项完成。
- [x] 6.3 更新 `README.md`：新增属性表（`theme`、`symbol`、`symbolDescription`、`exchange`、`defaultInterval`、`interval`、`onIntervalChange`）、`Interval` 取值表、主题与内置数据的说明、默认视野的说明。验证：`pnpm format:check` 通过。
- [x] 6.4 新增 `.changeset/` 文件（minor）：写明新增属性与 `Interval` 类型，以及默认视野、根元素角色的行为修正。验证：文件使用 Changesets 的 frontmatter 格式，包名与 `package.json` 的 `name` 一致。

## 7. 收尾验证

- [x] 7.1 运行 `pnpm check`，确认 lint 0 警告，格式、类型、测试覆盖率、构建、包测试与包 lint 全部通过。
- [x] 7.2 运行 `openspec validate ui-shell --strict`；逐条核对 delta spec 的每个场景都有对应的测试或 6.2 的实测记录，并列出本地无法验证的项（React 18 下的客户端渲染、GitHub Actions）。

### 场景核对记录

- `TradingChart.test.tsx` 的 shell、chrome 和 theme 用例覆盖默认挂载、追加类名、区域顺序、可访问名称、明暗重绘及平移缩放后的视野保持。绘图区扩宽、收起重绘与双倍像素比均有测试，布局尺寸见 6.2。
- data 和 ranges 用例覆盖三根外部数据、数据替换、内置数据无网络请求、周期切换后绘制变化、外部数据控件禁用、末尾 650 根、历史范围保持、覆盖不足复位、双击、范围选择、周期切换及拖动和滚轮取消高亮。`model.test.ts` 覆盖平移方向、缩放锚点、跨周期换算及时间窗口往返。
- `Menu.test.tsx`、`IntervalMenu.test.tsx` 和图表周期菜单测试覆盖键盘选择、焦点、Escape、外部关闭、翻转、三组 16 项、单选、受控回调及图例联动。`Legend.test.tsx` 和图表图例测试覆盖默认最后一根、十字光标跟随、离开恢复、涨跌和着色。
- 三个工具栏测试与 `ToolbarButton.test.tsx` 覆盖按钮顺序、禁用行为、激活状态、范围提示及左栏展开和收起。`useFullscreen.test.ts` 和图表 fullscreen 测试模拟进入、退出、系统事件、不支持和请求拒绝，原生全屏结果见 6.2。
- 本地 React 19 下 `pnpm check` 通过，222 个单元测试，4 个构建包测试。2026-12-14 使用独立临时项目中的 React 18.3.1、React DOM 18.3.1 与 jsdom 31.2.0 对构建的 ESM 包验证了客户端挂载、菜单门户、样式和周期切换、卸载。React 18 实际浏览器绘制与 GitHub Actions 尚未验证。
- 2026-12-14 在独立空白页面用原生按钮请求全屏，同样返回 `not granted`。该现象可脱离图表复现，仍待支持原生全屏的环境复测。
- 2026-12-16 在 Ego Lite 以 1920×884、DPR 1 复测，顶栏 38px、左栏 52px、绘图区从 (56, 42) 开始、底栏 39px，无页面溢出；暗色背景为 `#0f0f0f`。亮/暗截图分别为 `ui-shell-1920x884-light.png` 与 `ui-shell-1920x884-dark.png`。参考 demo 在相同尺寸下顶栏 38px、图表区从 (56, 42) 开始。Log scale 提示延迟 0.3s；周期菜单键盘从 1m 用 ArrowDown/Enter 选到 3m；把触发按钮临时放到 y=760 后，菜单向上翻转并收在 y=758。选择 1d 正确切到 1m 并高亮；收起左侧工具栏令绘图区宽度由 1864px 增至 1920px 后可还原。代理全屏请求触发 `fullscreenerror`；之后用户手动完成全屏进入与 Esc 退出走查，无失败报告。
