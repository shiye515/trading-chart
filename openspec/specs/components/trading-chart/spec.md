# components/trading-chart Specification

## Purpose
定义图表内核组件 `TradingChart` 的可观察行为：以 Canvas 2D 渲染蜡烛图与
成交量叠加，提供价格/时间坐标轴、十字光标、平移缩放交互与容器尺寸自适应，
并内置合成演示数据，使组件在无外部数据时也能完整展示。它是后续 UI 外壳、
指标与画线能力的渲染基座。

## Requirements

### Requirement: 组件挂载与根元素
`TradingChart` SHALL 渲染单个根元素，其类名列表以 `tc-chart` 开头并包含与当前主题
对应的修饰类（`tc-chart--light` 或 `tc-chart--dark`），随后将传入的 `className` 以
空格合并追加（去首尾与重复空白）。根元素 SHALL 铺满其父容器的宽度与高度，内部
依次布置：顶部为横跨全宽的顶栏；顶栏下方，左侧为左侧工具栏，右侧自上而下为
绘图区与底栏；绘图区占据顶栏与工具栏之外的剩余空间。

#### Scenario: 默认挂载
- **WHEN** 不带 props 渲染 `TradingChart`
- **THEN** 根元素存在且类名为 `tc-chart tc-chart--light`

#### Scenario: 追加类名
- **WHEN** 传入 `className="demo extra"`
- **THEN** 根元素类名为 `tc-chart tc-chart--light demo extra`

#### Scenario: 外壳布局
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏位于根元素顶部并横跨全宽，左侧工具栏位于顶栏下方并紧贴左边缘，底栏位于绘图区正下方，绘图区右侧紧贴根元素右边缘

### Requirement: 蜡烛序列渲染
默认 `candles` 样式下组件 SHALL 在主窗格内为每根可见 K 线绘制一支蜡烛，实体连接开盘价与收盘价，影线连接最高价与最低价。收盘价不低于开盘价时使用上涨色，否则使用下跌色。宽度自适应并在空间允许时保留间隙。

#### Scenario: 上涨与下跌蜡烛着色
- **WHEN** 传入先涨后跌两根 K 线
- **THEN** 两支蜡烛按时间顺序分别以上涨色与下跌色绘制

#### Scenario: 蜡烛宽度自适应
- **WHEN** 可见 K 线数量增多
- **THEN** 单根蜡烛宽度减小且所有可见蜡烛都能画出

### Requirement: 成交量叠加
全部样式 SHALL 在主窗格底部按同一时间轴先绘制半透明成交量柱，再绘制价格序列。柱色跟随显示的开收涨跌，成交量数值保持原始值。可见最大成交量柱高度占主窗格高度的固定比例，普通蜡烛保持不透明。

#### Scenario: 成交量柱着色
- **WHEN** 渲染一根上涨 K 线与其成交量
- **THEN** 该时间位置的成交量柱以半透明上涨色绘制

#### Scenario: 绘制层级
- **WHEN** 渲染带成交量的普通蜡烛或切换为折线
- **THEN** 全部成交量柱先于价格序列绘制，与价格时间位置一致

### Requirement: 价格轴

组件 SHALL 默认在主窗格右侧绘制单个常规自动价格轴，允许移到左侧再移回。按当前纵向范围和模式选择整齐、互不重叠的刻度。最新显示收盘价在轴内时 SHALL 有高亮标签和贯穿主窗格的虚线，超出时隐藏两者。倒置使高价在下、低价在上，再次倒置恢复。轴侧和方向变化 SHALL 保留时间窗口和价格范围，成交量仍从底部向上绘制。

#### Scenario: 自适应刻度

- **WHEN** 常规可见价格范围为 0 到 100
- **THEN** 价格轴使用能整除该范围的整齐步长（如 10 或 25），标签不重叠

#### Scenario: 最新价标签

- **WHEN** 传入若干根 K 线，最新价在默认视野内
- **THEN** 价格轴上出现以最新收盘价为文本的高亮标签，主窗格中出现对应虚线

#### Scenario: 左轴与倒置

- **WHEN** 将轴移至左侧并倒置，指向同一根 K 线的收盘位置
- **THEN** 价格刻度、最新价和光标价格标签只在左侧，较高价格的位置更低，光标时间与图例仍指向该根 K 线

### Requirement: 时间轴
组件 SHALL 在主窗格下方绘制时间轴，刻度标签格式随可见时间范围自适应，并使用当前图表显示时区的本地日历字段：日内范围显示时分，跨日范围显示日期，跨月范围突出月份。周期桶和 K 线时间戳仍为 UTC，不得因显示时区移动锚点。

#### Scenario: 日内格式
- **WHEN** 可见范围不超过一天
- **THEN** 时间轴标签使用"时:分"格式

#### Scenario: 跨月格式
- **WHEN** 可见范围跨越多个月份
- **THEN** 时间轴出现月份名称标签

#### Scenario: 时区日界
- **WHEN** 显示时区变更使一根 K 线落入另一个本地日期
- **THEN** 日期和月份刻度按新的本地日历更新，K 线位置和 UTC 时间戳不变

### Requirement: 十字光标
指针在主窗格内移动时，组件 SHALL 显示十字光标：竖线吸附到最近 K 线的中心，
横线跟随指针纵向位置，并在价格轴与时间轴上分别显示指针处价格与该 K 线在当前显示时区中的时间标签；指针离开图表后十字光标及其轴标签 SHALL 隐藏。切换显示时区不得改变吸附的 K 线或价格读数。

#### Scenario: 悬停显示
- **WHEN** 指针移入主窗格并移动
- **THEN** 出现十字光标线，且价格轴与时间轴各出现一个跟随的标签

#### Scenario: 离开隐藏
- **WHEN** 指针移出图表区域
- **THEN** 十字光标线与两个轴标签全部隐藏

#### Scenario: 时区变化后的光标时间
- **WHEN** 保持指针所指 K 线不变并将显示时区从 UTC 切至 Exchange
- **THEN** 时间标签改为该交易所时区的当地时间，价格及 K 线索引不变

### Requirement: Configure crosshair guide color
`TradingChart` SHALL accept optional `crosshairColor`. When omitted, the current theme crosshair color SHALL be used. The option SHALL affect local crosshair strokes and synchronized vertical guides only; labels and reported values SHALL remain unchanged.

#### Scenario: Keep theme crosshair color by default
- **WHEN** `crosshairColor` is omitted
- **THEN** crosshair guides use the current theme color

#### Scenario: Apply a custom crosshair color
- **WHEN** a consumer supplies `crosshairColor`
- **THEN** local and synchronized crosshair guide strokes use that color without changing labels or callback values

### Requirement: Configure crosshair line style
`TradingChart` SHALL accept optional `crosshairLineStyle` with `solid`, `dashed` or `dotted` values. When omitted or invalid at runtime, the style SHALL remain `dashed`. The option SHALL affect local horizontal/vertical guides and synchronized vertical guides without changing crosshair mapping, labels or callback values.

#### Scenario: Keep dashed crosshair by default
- **WHEN** `crosshairLineStyle` is omitted
- **THEN** local and synchronized crosshair guides remain dashed

#### Scenario: Apply a custom crosshair line style
- **WHEN** a consumer supplies `solid` or `dotted`
- **THEN** local and synchronized crosshair guide strokes use that style while labels and reported values remain unchanged

#### Scenario: Fall back from an invalid line style
- **WHEN** a runtime value outside the supported line-style union is supplied
- **THEN** crosshair guide strokes remain dashed

### Requirement: Override displayed price precision
`TradingChart` SHALL accept `pricePrecision` (integer 0–10). A valid explicit value SHALL control all primary-price labels. Otherwise, raw-price labels SHALL use valid resolved `minMove / priceScale` precision when representable in 0–10 digits; percent/indexed axis labels SHALL use visible tick-step precision. Without usable metadata, automatic precision SHALL retain the existing tick-step behavior. Formatting SHALL NOT alter raw data, scale calculations or callbacks.

#### Scenario: Use a configured precision
- **WHEN** `pricePrecision` is set to 3
- **THEN** displayed primary prices use exactly three fractional digits throughout the chart

#### Scenario: Preserve automatic precision by default
- **WHEN** `pricePrecision` and valid `minMove`/`priceScale` metadata are omitted
- **THEN** displayed prices continue using the current tick-step-derived precision

#### Scenario: Use symbol minimum tick precision
- **WHEN** `pricePrecision` is omitted and a resolved symbol has `minMove=1` and `priceScale=1000`
- **THEN** raw prices and price differences display three fractional digits in the legend, regular/log price labels and crosshair; percent/indexed axis labels retain automatic scale-step precision

#### Scenario: Preserve raw values
- **WHEN** a configured precision rounds a displayed label
- **THEN** chart data and callback price values retain their original numeric precision

#### Scenario: Reject invalid precision values
- **WHEN** `pricePrecision` is negative, greater than 10, fractional or non-finite
- **THEN** the chart falls back to automatic precision and remains usable

### Requirement: Display an optional generic text watermark
`TradingChart` SHALL accept optional `watermark` text. When omitted or empty, it SHALL render no watermark. When non-empty, it SHALL render the text as a low-contrast, non-interactive overlay inside the plot area in light and dark themes. The watermark SHALL not alter chart data, scales, hit testing or pointer/keyboard interactions.

#### Scenario: Watermark is omitted or empty
- **WHEN** `watermark` is omitted or an empty string
- **THEN** no watermark text is visible

#### Scenario: Display configured watermark across themes
- **WHEN** non-empty `watermark` text is supplied and the chart uses either theme
- **THEN** the text is visible with low contrast inside the plot and remains independent of chart interactions

#### Scenario: Update watermark text
- **WHEN** the `watermark` prop changes while the chart is mounted
- **THEN** the visible watermark updates to the new text without changing the viewport

### Requirement: Optional chart-grid crosshair time synchronization
`TradingChartGrid` SHALL accept `syncCrosshair`, defaulting to `false`. When enabled, hovering a visible panel in normal cursor mode SHALL broadcast the hovered bar's UTC time to the other visible panels. Each receiving chart SHALL snap to its nearest visible bar, show a vertical guide and use its own bar values for the legend. Receiving charts SHALL NOT show a horizontal price line or change their viewport.

#### Scenario: Synchronize visible chart panels
- **WHEN** hover a visible chart's plot with `syncCrosshair` enabled
- **THEN** other visible charts show a vertical guide at the nearest visible bar for the same UTC time and update their local legend values

#### Scenario: Hide when time is not visible
- **WHEN** the synchronized UTC time maps outside a receiving chart's visible time range
- **THEN** that chart hides the synchronized guide without panning or zooming

#### Scenario: Clear synchronization outside the plot
- **WHEN** the source pointer leaves the chart, moves over an axis, or leaves normal cursor mode
- **THEN** synchronized guides and their linked legend values clear from other panels

#### Scenario: Disable synchronization by default or prop
- **WHEN** `syncCrosshair` is omitted or `false`
- **THEN** each panel displays only its own crosshair and does not affect other charts

### Requirement: Keyboard crosshair navigation
When the chart plot has keyboard focus and the Cursor tool is active, `ArrowLeft` and `ArrowRight` SHALL move the crosshair by one adjacent visible display bar. With no local crosshair, navigation SHALL start from the latest visible bar and apply the requested direction. Movement SHALL retain the current vertical price level, or use the main-pane midpoint when none exists. It SHALL clamp at visible edges without changing the viewport.

#### Scenario: Move to an adjacent visible bar
- **WHEN** the focused plot receives `ArrowLeft` or `ArrowRight` in Cursor mode
- **THEN** the crosshair moves exactly one visible display bar in that direction and the viewport stays unchanged

#### Scenario: Start without an active crosshair
- **WHEN** the focused plot receives `ArrowLeft` or `ArrowRight` while no local crosshair is active
- **THEN** the crosshair starts from the latest visible bar, moves one bar in the requested direction and uses the main-pane midpoint for its price level

#### Scenario: Stop at a visible edge
- **WHEN** keyboard navigation reaches the first or last visible bar
- **THEN** further movement in that direction remains at the edge without panning or zooming

### Requirement: Respect non-Cursor drawing modes
Arrow-key navigation SHALL NOT move the crosshair or create a drawing while a drawing tool other than Cursor is active.

#### Scenario: Ignore non-Cursor drawing tools
- **WHEN** the focused plot receives an arrow key while a drawing tool other than Cursor is active
- **THEN** keyboard crosshair navigation does not change the crosshair or create a drawing

### Requirement: Clear keyboard crosshair with Escape
When no drawing or measurement action consumes `Escape`, it SHALL clear an active keyboard crosshair and report the clear through `onCrosshairMove`.

#### Scenario: Clear a keyboard crosshair
- **WHEN** a keyboard crosshair is active and Escape is pressed with no drawing or measurement action to cancel
- **THEN** the crosshair clears and `onCrosshairMove` receives `null`

### Requirement: Synchronize keyboard crosshair movement
When `syncCrosshair` is enabled, a keyboard crosshair move in a visible chart SHALL broadcast the selected display bar's UTC time to other visible panels, which SHALL show their nearest-bar vertical guide without changing their viewport.

#### Scenario: Synchronize a keyboard move
- **WHEN** a focused chart moves its crosshair with an arrow key and `syncCrosshair` is enabled
- **THEN** other visible panels show their nearest-bar vertical guide and report the mapped bar through `onCrosshairMove`

### Requirement: Report local crosshair data
`TradingChart` SHALL accept optional `onCrosshairMove`. When the local crosshair maps to a loaded primary bar, it SHALL report a `CrosshairMoveEvent` whose UTC millisecond `time` matches the raw primary `Bar`. `price` SHALL be the original price under the pointer in the main price pane and `null` outside that pane. Replay events SHALL not expose bars beyond the replay cursor. When the local crosshair clears, the callback SHALL receive `null`.

#### Scenario: Hover a primary bar
- **WHEN** the local crosshair moves over a loaded primary bar in the main price pane
- **THEN** `onCrosshairMove` receives that raw bar, its UTC time and the pointer's original price

#### Scenario: Hover another pane
- **WHEN** the local crosshair moves over an indicator pane
- **THEN** `onCrosshairMove` reports the mapped primary bar and time with `price: null`

#### Scenario: Clear the local crosshair
- **WHEN** the pointer leaves the chart or the local crosshair is cleared
- **THEN** `onCrosshairMove` receives `null`

#### Scenario: Respect Bar Replay cursor
- **WHEN** the local crosshair moves during Bar Replay
- **THEN** the reported bar is no later than the replay cursor

### Requirement: Report synchronized crosshair data
When `syncCrosshair` displays a vertical guide in a receiving chart, its optional `onCrosshairMove` SHALL report the nearest loaded primary bar for that guide's UTC time with `price: null`. When the synchronized guide clears or is outside the receiver's visible range, the callback SHALL receive `null`.

#### Scenario: Receive synchronized crosshair time
- **WHEN** another visible panel moves its crosshair to a time represented in this chart's visible data
- **THEN** this chart reports the nearest loaded primary bar and UTC time with `price: null`

#### Scenario: Clear a synchronized crosshair
- **WHEN** the source crosshair leaves or its time is outside the receiver's visible range
- **THEN** the receiver reports `null`

### Requirement: Report primary bar clicks
`TradingChart` SHALL accept optional `onBarClick`. A completed non-drag primary click or tap in Cursor mode that maps to a loaded primary bar SHALL report a `BarClickEvent` containing UTC millisecond `time`, the raw primary `bar`, and the original main-pane `price`; `price` SHALL be `null` in indicator panes. The event time SHALL match `bar.time`, and Bar Replay SHALL limit reports to bars through its cursor. The callback SHALL not change chart state.

#### Scenario: Click a primary bar
- **WHEN** the user clicks or taps a loaded bar in the main price pane in Cursor mode
- **THEN** `onBarClick` receives that raw bar, its UTC time and the pointer's original price

#### Scenario: Click an indicator pane
- **WHEN** the user clicks or taps within a loaded bar's time position in an indicator pane in Cursor mode
- **THEN** `onBarClick` reports the mapped primary bar and time with `price: null`

#### Scenario: Click during Bar Replay
- **WHEN** the user clicks a loaded bar while Bar Replay is active
- **THEN** `onBarClick` reports no bar later than the replay cursor

### Requirement: Ignore non-click chart gestures
`onBarClick` SHALL NOT fire for pointer drags, clicks on price/time axes, drawing-tool interactions or the click used to choose a Bar Replay start.

#### Scenario: Ignore a drag or axis click
- **WHEN** the user drags to pan the chart or clicks a price/time axis
- **THEN** `onBarClick` is not invoked

#### Scenario: Ignore drawing and Replay selection
- **WHEN** the user clicks with a drawing tool active, selects an existing drawing, or chooses a Bar Replay start bar
- **THEN** `onBarClick` is not invoked

### Requirement: Optional chart-grid time-scale synchronization
`TradingChartGrid` SHALL accept `syncTimeScale`, defaulting to `false`. When enabled, horizontal panning or wheel zooming in a visible panel's normal cursor plot SHALL broadcast its visible UTC time range to other visible panels. Each receiver SHALL map that range through its own bars and viewport without changing its price scale. The grid layout and splits SHALL remain unchanged.

#### Scenario: Synchronize a pan or wheel zoom
- **WHEN** pan or wheel-zoom the time scale of a visible panel with `syncTimeScale` enabled
- **THEN** other visible panels show the corresponding UTC time range while keeping their own price scales and chart data

#### Scenario: Keep a receiver unchanged when history is insufficient
- **WHEN** a receiving chart cannot map the requested start time because its loaded data does not cover that range
- **THEN** it keeps its current viewport and does not pan or zoom to another range

#### Scenario: Do not rebroadcast a received time range
- **WHEN** a panel applies a time range received from another panel
- **THEN** it does not broadcast that change back to the grid

#### Scenario: Do not synchronize hidden panels or disabled mode
- **WHEN** a panel is hidden by the current layout or `syncTimeScale` is omitted or `false`
- **THEN** no synchronized time range is applied to that panel

### Requirement: Optional chart-grid manual price-scale synchronization
`TradingChartGrid` SHALL accept `syncPriceScale`, defaulting to `false`. When enabled, dragging a visible panel's price axis in normal cursor mode SHALL share its manual raw-price range with visible sibling panels whose current symbol is identical. Receivers SHALL preserve their own price-axis mode, side, inversion, interval and time viewport. Different symbols SHALL remain independent.

#### Scenario: Synchronize a same-symbol price range
- **WHEN** drag a visible chart's price axis with `syncPriceScale` enabled
- **THEN** visible sibling charts with the same symbol use the resulting manual raw-price range

#### Scenario: Keep different symbols independent
- **WHEN** another visible panel has a different symbol
- **THEN** its price range remains unchanged by the source panel's axis drag

#### Scenario: Preserve receiver axis preferences
- **WHEN** a same-symbol receiver applies a manual price range
- **THEN** its price-axis mode, side, inversion and time viewport remain unchanged

#### Scenario: Ignore incompatible ranges for log mode
- **WHEN** the synchronized range is non-positive and a receiver uses log mode
- **THEN** that receiver keeps its current manual or automatic range

#### Scenario: Keep synchronization opt-in and visible-only
- **WHEN** `syncPriceScale` is omitted or `false`, or a panel is hidden by the grid
- **THEN** no synchronized price range is applied

### Requirement: 平移与缩放
组件 SHALL 支持在主窗格内水平拖拽平移可见范围，滚轮以指针位置为中心缩放可见 K 线数量，双击恢复由 `defaultVisibleBars` 决定的默认时间视野；Zoom in 工具 SHALL 通过拖拽选区放大主窗格的时间和价格范围。用户平移或缩放时间窗口后，底栏当前高亮的范围标签 SHALL 取消高亮。价格轴上的操作 SHALL 保留时间窗口、周期和范围高亮。光标选择模式中的空白处拖拽 SHALL 平移图表；活动绘图工具的点击与拖动 SHALL 优先执行相应工具，不得误触发平移。

#### Scenario: 拖拽平移
- **WHEN** 在选择模式按住并向左拖动主窗格空白处
- **THEN** 可见范围向更晚的 K 线移动

#### Scenario: 滚轮缩放
- **WHEN** 在主窗格上滚动滚轮
- **THEN** 可见 K 线数量减少或增多，缩放以指针位置为锚点

#### Scenario: 双击复位
- **WHEN** 先平移或缩放，再双击主窗格空白处
- **THEN** 视野复位为最新端按 `defaultVisibleBars` 显示的默认时间视野

#### Scenario: 交互取消范围高亮
- **WHEN** 选中范围标签后拖拽或滚轮缩放主窗格空白处
- **THEN** 该范围标签不再高亮

#### Scenario: 绘图拖动不平移图表
- **WHEN** 在绘图工具模式中拖动创建矩形
- **THEN** 添加矩形且横向时间视野不变

#### Scenario: 放大选中区域
- **WHEN** 激活 Zoom in 并在价格绘图区拖动宽、高均至少为 8 CSS 像素的矩形后释放
- **THEN** 可见时间范围与价格范围适配所选区域，当前价格轴模式、轴侧和倒置状态保持不变，范围标签取消高亮，且不创建绘图或历史项

### Requirement: Zoom in 区域选择模式
Zoom in 工具 SHALL 在价格绘图区显示随鼠标或单指拖动更新的矩形预览。有效放大后该工具 SHALL 保持激活，允许连续选择区域；点击或宽、高任一小于 8 CSS 像素的拖动 SHALL 不改变视野。预览不属于绘图对象，且不进入撤销/重做历史或布局。

#### Scenario: 激活并重复放大
- **WHEN** 用户选择 Zoom in 并完成一次有效区域放大
- **THEN** 按钮保持激活，之后仍可拖动选择另一个放大区域

#### Scenario: 取消区域选择
- **WHEN** 有未释放的区域预览时按 Escape，或在 Zoom in 模式选择其他工具
- **THEN** 预览消失，未完成区域不改变视野，Escape 恢复 Cursor

#### Scenario: 触摸缩放冲突
- **WHEN** 单指在 Zoom in 模式拖动预览后开始双指手势
- **THEN** 未释放的区域选择取消，双指手势继续执行常规图表缩放

### Requirement: 数据来源

组件 SHALL 按以下优先级选择唯一来源。传入 `data`（按时间升序的 K 线数组，含空数组）时渲染该数据，`data` 变化时回到默认视野，忽略 `datafeed`。仅提供 `datafeed` 时使用该行情源。两者均未提供时使用内置合成演示数据，按当前周期确定性生成蜡烛序列，每个周期对应一个固定序列，不发起任何网络请求。

周期类控件（顶栏与图例的周期入口、底栏的范围标签）仅在以下任一情况可用：未传入 `data`（图表自管数据），或同时传入受控的 `interval` 与 `onIntervalChange`（由使用者提供与周期匹配的数据）。其余情况这些控件 SHALL 为不可用。

#### Scenario: 外部数据

- **WHEN** 传入包含三根 K 线的 `data`
- **THEN** 图表恰好渲染这三根蜡烛

#### Scenario: 外部数据更新

- **WHEN** `data` 属性变为另一个数组
- **THEN** 图表渲染新数组并以默认视野显示

#### Scenario: 内置演示数据

- **WHEN** 不带 `data` 和 `datafeed` 渲染
- **THEN** 图表渲染出当前周期对应的非空合成蜡烛序列，且全程无网络请求

#### Scenario: 内置数据随周期变化

- **WHEN** 不带 `data` 和 `datafeed` 渲染，并把周期从 `1h` 切换为 `5m`
- **THEN** 图表改为渲染 5 分钟周期的合成序列，K 线数量与 `1h` 周期时不同

#### Scenario: 周期控件不可用

- **WHEN** 传入 `data`，且未同时传入 `interval` 与 `onIntervalChange`
- **THEN** 周期按钮与全部范围标签为不可用

#### Scenario: 空数组优先

- **WHEN** 挂载时同时提供 `data={[]}` 和 `datafeed`
- **THEN** 图表为空，行情源没有收到调用，移除 `data` 后才开始读取行情

### Requirement: 尺寸自适应
组件 SHALL 监听绘图区尺寸变化并重新布局：画布 CSS 尺寸与绘图区一致，画布物理
像素尺寸等于 CSS 尺寸乘以设备像素比，重绘后内容无拉伸变形。

#### Scenario: 容器变宽
- **WHEN** 根元素宽度变大
- **THEN** 绘图区随之变宽，画布 CSS 宽度与绘图区一致，物理宽度按设备像素比缩放并重绘

#### Scenario: 工具栏收起
- **WHEN** 左侧工具栏被收起
- **THEN** 绘图区向左扩展并重绘

### Requirement: Multi-chart grid layout
The exported `TradingChartGrid` SHALL arrange one or more chart children in single, two-column, two-row or four-panel presets. An accessible layout selector SHALL indicate the active preset; presets SHALL be disabled when fewer children than required are supplied. Visible panels SHALL fill the available grid area.

#### Scenario: Select an available preset
- **WHEN** select a preset whose chart-count requirement is met
- **THEN** the requested number of panels appears in the specified arrangement and the active preset is announced

#### Scenario: Disable unavailable presets
- **WHEN** fewer chart children are supplied than a preset requires
- **THEN** that preset control is disabled and cannot be selected

#### Scenario: Resize the grid container
- **WHEN** the parent grid container changes size
- **THEN** visible chart panels resize to their cells and redraw without distortion

### Requirement: Controlled chart-grid selection
`TradingChartGrid` SHALL accept a controlled `layout` or an uncontrolled `defaultLayout` (defaulting to single). Selecting a supported preset SHALL call `onLayoutChange`; in controlled mode the visible layout SHALL follow the `layout` prop.

#### Scenario: Select an uncontrolled preset
- **WHEN** select a supported preset without a controlled `layout`
- **THEN** the selected preset remains active until changed again

#### Scenario: Request a controlled preset
- **WHEN** select a supported preset while a controlled `layout` is supplied
- **THEN** `onLayoutChange` reports the request and the visible layout changes after the prop update

### Requirement: Independent chart-panel state
Each chart child SHALL retain its own `TradingChart` state. Switching presets SHALL hide excess children without unmounting them, preserving their viewport, drawings and indicators for when they are shown again. Child chart state SHALL remain independent from other panels.

#### Scenario: Restore a hidden panel
- **WHEN** switch from a preset that displays a child to one that hides it, then switch back
- **THEN** the child's prior chart state is restored without changes to other panels

### Requirement: Focus and restore chart-grid panels
In a multi-panel layout, each visible chart panel SHALL provide an accessible focus control. Focusing a panel SHALL expand it across the grid pane area while preserving the selected preset and split ratios for restoration. A restore control SHALL return to the prior layout. All chart children SHALL remain mounted throughout.

#### Scenario: Focus a chart panel
- **WHEN** activate a visible panel's focus control in a multi-panel layout
- **THEN** that chart fills the grid pane area, the control announces restore, and other charts remain mounted but hidden

#### Scenario: Restore the previous grid layout
- **WHEN** activate restore while a panel is focused
- **THEN** the previous preset, split ratios and visible panel arrangement return

#### Scenario: Change the selected preset while focused
- **WHEN** select another available grid preset while a panel is focused
- **THEN** focus mode ends and the newly selected preset is displayed

#### Scenario: Keep single-chart layout unchanged
- **WHEN** the grid contains one chart or uses the single-chart preset
- **THEN** no panel focus control is displayed

### Requirement: Resizable chart-grid panels
The two-column, two-row and four-panel grid presets SHALL provide separators for resizing panel splits. Pointer dragging SHALL adjust a split between 20% and 80%; ArrowLeft/ArrowRight SHALL resize column splits and ArrowUp/ArrowDown SHALL resize row splits. Four-panel layouts SHALL allow column and row splits to change independently. Single-chart layouts SHALL not expose separators.

#### Scenario: Resize two columns with a pointer
- **WHEN** drag the vertical separator in a two-column layout
- **THEN** the left and right panel sizes update continuously and remain within the 20–80% bounds

#### Scenario: Resize two rows with the keyboard
- **WHEN** focus a horizontal separator in a two-row layout and press ArrowUp or ArrowDown
- **THEN** the top and bottom split changes in the requested direction and the separator exposes its current value

#### Scenario: Resize a four-panel layout
- **WHEN** drag or keyboard-adjust a vertical or horizontal separator in a four-panel layout
- **THEN** only the matching column or row ratio changes, with both panels in that band sharing the adjusted split

#### Scenario: No separators in a single-chart layout
- **WHEN** the grid uses the single-chart preset
- **THEN** no resize separators are rendered or keyboard focusable

### Requirement: Manage named chart-grid workspaces
`TradingChartGrid` SHALL offer accessible Save grid layout and Chart grid layouts controls. Its optional `gridLayoutStorage` adapter SHALL default to browser `localStorage`; `null` SHALL disable persistence. Users SHALL be able to save, list, load and delete named workspaces. Storage failures SHALL be announced without changing the current grid or chart state.

#### Scenario: Save a workspace
- **WHEN** save a valid name while every child panel exposes chart state
- **THEN** one named workspace is stored and appears in the layouts manager

#### Scenario: Disable workspace persistence
- **WHEN** `gridLayoutStorage` is `null` or unavailable
- **THEN** persistence actions are disabled with an accessible explanation

### Requirement: Persist complete grid and child chart configuration
A saved workspace SHALL contain the selected grid preset, column and row split ratios, and each child chart's saved-layout configuration in panel order. Each child configuration SHALL include its existing chart layout state, including symbol, interval, style, theme, indicators and drawings.

#### Scenario: Restore panel configurations
- **WHEN** load a saved workspace with a matching set of chart panels
- **THEN** the preset and split ratios return and each panel restores its corresponding saved chart configuration

### Requirement: Validate workspace restoration before applying
A workspace SHALL be validated against the current panel count and child chart readiness before changes are applied. If panel counts differ, content is invalid, or any chart cannot prepare its saved configuration, the restore SHALL fail without partially changing the grid or any chart.

#### Scenario: Reject a workspace with a different panel count
- **WHEN** load a saved workspace whose panel count differs from the current grid
- **THEN** an accessible error is shown and all current layouts and chart states remain unchanged

#### Scenario: Reject a chart configuration that cannot load
- **WHEN** any child chart cannot resolve or validate its saved configuration
- **THEN** no child chart or grid setting is changed and the failure is announced

### Requirement: 无障碍与语义
绘图区元素 SHALL 具有 `role="img"` 与描述图表内容的 `aria-label`，其中包含品种
代码、周期与 K 线数量；根元素 SHALL 为 `role="group"`，并以品种代码作为其可访问
名称。外壳中的每个按钮 SHALL 具有非空的可访问名称（`aria-label`）。

#### Scenario: 无障碍标注
- **WHEN** 传入 `symbol="ACME"` 渲染 `TradingChart`（默认周期 `1h`）
- **THEN** 绘图区具备 `role="img"`，其 `aria-label` 包含 `ACME`、`1h` 与 K 线数量；根元素具备 `role="group"`，可访问名称包含 `ACME`

#### Scenario: 按钮可访问名称
- **WHEN** 渲染 `TradingChart`
- **THEN** 外壳中每个 `button` 都有非空的 `aria-label`

### Requirement: 主题切换
组件 SHALL 通过 `theme` 属性选择主题：`light`（默认）或 `dark`。画布内容（背景、
网格、蜡烛、成交量、坐标轴、十字光标）与外壳（工具栏、图例、菜单、提示）SHALL
使用同一主题的配色；主题变化 SHALL 触发重绘，且保持当前视野。

#### Scenario: 切换主题
- **WHEN** 以 `theme="dark"` 渲染，随后把 `theme` 改为 `"light"`
- **THEN** 根元素修饰类由 `tc-chart--dark` 变为 `tc-chart--light`，画布以对应主题的背景色重绘

#### Scenario: 保持视野
- **WHEN** 平移图表后切换主题
- **THEN** 可见 K 线范围不变

### Requirement: 顶栏
组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 渲染 `TradingChart` 且提供行情源、未传入静态 `data`
- **THEN** Compare、品种搜索、指标和设置入口可用，其余尚未实现的顶栏工具保持禁用

#### Scenario: Indicator templates 入口受存储能力控制
- **WHEN** 渲染图表且模板存储可用，或存储显式禁用/不可用
- **THEN** Indicator templates 按钮分别可用或不可用，并通过提示说明不可用原因；此状态不依赖行情源

### Requirement: 后续阶段才可用的控件
Patterns SHALL 可用并提供 Triangle pattern 工具。Prediction and measurement tools SHALL 可用并提供 Price range、Date and Price Range、Anchored VWAP、Long position、Short position 工具。Icons SHALL 可用并提供 Star、Flag、Circle、Arrow 标记菜单。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in SHALL 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

#### Scenario: 不可用控件
- **WHEN** 点击上述不可用按钮
- **THEN** 图表状态不变，图表样式按钮仍可打开菜单

#### Scenario: 不可用切换控件显示激活态
- **WHEN** 某个切换控件在激活状态下不可用
- **THEN** 该控件同时具有 `aria-disabled="true"` 和 `aria-pressed="true"`，点击后状态不变

#### Scenario: 自动缩放初始激活
- **WHEN** 默认渲染图表
- **THEN** 自动缩放按钮可用且具有 `aria-pressed="true"`

#### Scenario: Patterns 菜单
- **WHEN** 打开绘图工具栏中的 Patterns
- **THEN** 菜单提供 Triangle pattern，按钮可用且不显示不可用提示

#### Scenario: 布局存储不可用
- **WHEN** 图表没有可用的布局存储适配器
- **THEN** Save chart layout 与 Chart layouts 不可用并说明原因

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

#### Scenario: 清除控件空状态
- **WHEN** 图表没有任何绘图对象
- **THEN** 清除全部绘图按钮不可用；光标、绘图、磁吸、锁定、隐藏及对象树按钮可用

#### Scenario: 选择 Date and Price Range
- **WHEN** 打开 Prediction and measurement tools 并选择 Date and Price Range
- **THEN** 菜单关闭，Date and Price Range 工具变为活动状态

#### Scenario: 选择 Anchored VWAP
- **WHEN** 打开 Prediction and measurement tools 并选择 Anchored VWAP
- **THEN** 菜单关闭，Anchored VWAP 工具变为活动状态

### Requirement: 下拉菜单
所有下拉菜单 SHALL 遵循统一行为：

- 菜单展开在触发控件下方 2px 处并与触发控件左边缘对齐；下方空间不足时改为在
  上方展开并与下边缘对齐；超出视口时在水平方向内收。
- 打开时焦点移到当前选中项，没有选中项时移到首个可用项。
- ↑ 与 ↓ 在可用项之间循环移动焦点，Home 与 End 跳到首项与末项，Enter 或空格
  选中当前项并关闭，Escape 关闭并把焦点还给触发控件。
- 点击菜单外部、选中一项或窗口尺寸变化时关闭。
- 同一时刻最多展开一个菜单。

菜单 SHALL 具有 `role="menu"`，选项具有 `role="menuitem"`（单选菜单的选项使用
`role="menuitemradio"`，并以 `aria-checked` 标识当前项），分组名称可被辅助技术
识别；触发控件带有 `aria-haspopup="menu"` 与同步的 `aria-expanded`。

#### Scenario: 键盘操作
- **WHEN** 焦点在周期按钮上依次按 Enter、↓、Enter
- **THEN** 菜单打开，焦点移到当前选中项的下一项，该项被选中且菜单关闭

#### Scenario: Escape 关闭
- **WHEN** 菜单打开时按 Escape
- **THEN** 菜单关闭，触发控件的 `aria-expanded` 变为 `false`，焦点回到触发控件

#### Scenario: 点击外部关闭
- **WHEN** 菜单打开时点击菜单与触发控件之外的位置
- **THEN** 菜单关闭

#### Scenario: 下方空间不足
- **WHEN** 触发控件下方剩余空间小于菜单高度
- **THEN** 菜单在触发控件上方展开

### Requirement: 周期菜单
顶栏的周期按钮 SHALL 显示当前周期的短标签（如 `1h`、`1D`）。激活后打开周期菜单，
按 Minutes、Hours、Days 三组列出全部 16 个周期（1、3、5、15、30、45 分钟；
1、2、3、4 小时；1 天、1 周、1 月、3 月、6 月、12 月）；选项为单选类型
（`role="menuitemradio"`），当前周期对应项带有 `aria-checked="true"`。选择后
SHALL 关闭菜单、更新按钮标签，并按"数据来源"与"默认视野与范围标签"需求更新
图表。

周期受 `interval` 属性控制时以属性值为准，并通过 `onIntervalChange` 通知变更；
未受控时以 `defaultInterval`（默认 `1h`）为初值并在组件内部维护。

#### Scenario: 打开周期菜单
- **WHEN** 激活周期按钮
- **THEN** 菜单出现 16 个 `menuitemradio`，分为名称为 Minutes、Hours、Days 的三组，当前周期对应项带有 `aria-checked="true"`

#### Scenario: 选择周期
- **WHEN** 在周期菜单中选择 `30 minutes`
- **THEN** 菜单关闭，周期按钮显示 `30m`

#### Scenario: 受控周期
- **WHEN** 传入 `interval="1h"` 与 `onIntervalChange`，并在菜单中选择 `5 minutes`
- **THEN** `onIntervalChange` 以 `5m` 被调用，在属性更新前周期按钮仍显示 `1h`

### Requirement: Optional chart-grid interval synchronization
`TradingChartGrid` SHALL accept `syncInterval`, defaulting to `false`. When enabled, a visible chart's user-selected interval SHALL be requested for the other visible panels. Each panel SHALL continue using its own datafeed and symbol. Synchronization SHALL NOT change the selected grid layout or split ratios.

#### Scenario: Synchronize visible intervals
- **WHEN** select an interval from a visible panel's interval menu or range tab with `syncInterval` enabled
- **THEN** the other visible panels request the same interval and load their own series at that interval

#### Scenario: Keep controlled panels controlled
- **WHEN** a receiving panel has a controlled `interval` prop
- **THEN** its `onIntervalChange` callback receives the synchronized interval and its displayed interval changes only when the controlling prop updates

#### Scenario: Do not synchronize disabled panels
- **WHEN** a receiving panel's interval controls are disabled for static data
- **THEN** the synchronized interval does not change that panel's interval or data

#### Scenario: Exclude hidden panels and prevent loops
- **WHEN** synchronization reaches a visible panel or a panel becomes hidden
- **THEN** only visible sibling panels are requested; a received interval request SHALL NOT rebroadcast to other panels

#### Scenario: Keep synchronization disabled by default
- **WHEN** `syncInterval` is omitted or `false`
- **THEN** changing one panel's interval does not change another panel's interval

### Requirement: Default visible bar count option
`TradingChart` SHALL accept optional `defaultVisibleBars` as an integer from 1 through 6,000, defaulting to 650. Invalid values SHALL fall back to 650.

#### Scenario: 默认视野
- **WHEN** `defaultVisibleBars` is omitted and 1,000 bars are supplied
- **THEN** the initial and reset view shows the latest 650 bars

#### Scenario: Fewer bars and invalid values
- **WHEN** fewer bars than requested are available, or `defaultVisibleBars` is fractional, non-positive or greater than 6,000
- **THEN** fewer bars show all available data, while an invalid value uses the default of 650

### Requirement: Default visible viewport behavior
Initial display, data replacement and default resets SHALL show up to `defaultVisibleBars` latest bars, subject to minimum bar width. A supplied `visibleTimeRange` SHALL control the viewport. On interval changes, a covered prior UTC range SHALL be preserved; otherwise the new series SHALL use its configured default view.

#### Scenario: Configure the default view
- **WHEN** `defaultVisibleBars` is 900 and at least 900 bars are available
- **THEN** the default view shows 900 bars

#### Scenario: Explicit visible range
- **WHEN** both `defaultVisibleBars` and a valid `visibleTimeRange` are supplied
- **THEN** the explicit time range controls the viewport

#### Scenario: 周期切换保持时间范围
- **WHEN** 在 `1h` 周期下平移到某一时间段后切换到 `15m`
- **THEN** 可见时间段的起止与切换前一致（容差为一个 `15m` 周期）

#### Scenario: 新序列覆盖不足
- **WHEN** 在 `1D` 周期下平移到一年前的数据后切换到 `1h`
- **THEN** 图表显示 `1h` 序列按 `defaultVisibleBars` 配置的默认视野

### Requirement: Datafeed default history target
The primary Datafeed SHALL load enough history to populate `defaultVisibleBars`, unless its provider reaches the start of available history.

#### Scenario: Load configured Datafeed history
- **WHEN** `defaultVisibleBars` is 900 and the Datafeed has at least 900 bars available
- **THEN** enough history is loaded to fill the default view

### Requirement: 范围标签周期与时长映射
底栏 SHALL 提供 `5y`、`1y`、`6m`、`3m`、`1m`、`5d`、`1d` 范围标签，各标签对应以下周期和可见时长。图表自管数据时，选择标签 SHALL 设置对应周期与截至最后一根 K 线的可见时长并高亮；受控周期时只请求周期，不改变高亮。

| 标签 | 周期   | 时长   |
| ---- | ------ | ------ |
| 5y   | 1 周   | 5 年   |
| 1y   | 1 周   | 1 年   |
| 6m   | 2 小时 | 6 个月 |
| 3m   | 1 小时 | 3 个月 |
| 1m   | 30 分钟 | 1 个月 |
| 5d   | 5 分钟 | 5 天   |
| 1d   | 1 分钟 | 1 天   |

#### Scenario: 选择范围标签
- **WHEN** 用户选择 `1d` 范围标签
- **THEN** 图表切换至 `1m` 周期并显示最后一根 K 线前一日的可见范围

#### Scenario: 范围标签取消高亮
- **WHEN** 选中 `1d` 标签后通过周期菜单切换周期
- **THEN** `1d` 标签不再高亮

### Requirement: Expose a go-to-latest action
When the latest loaded primary bar is outside the visible range and Bar Replay is inactive, the bottom toolbar SHALL expose an accessible `Go to latest bar` action. It SHALL be hidden or disabled when no primary bars are loaded or the latest bar is already visible.

#### Scenario: Browse away from the latest bar
- **WHEN** the user pans until the newest loaded bar is outside the visible range
- **THEN** the bottom toolbar exposes `Go to latest bar`

#### Scenario: Latest bar is visible or replay is active
- **WHEN** the newest loaded bar is visible, no primary bars are loaded, or Bar Replay is active
- **THEN** `Go to latest bar` is unavailable

### Requirement: Return to the latest loaded bar without resetting zoom
Activating `Go to latest bar` SHALL move the newest loaded primary bar to the right edge using the existing right margin. It SHALL preserve current bar spacing and price-scale settings, clear the active range highlight and crosshair, and SHALL NOT fetch history.

#### Scenario: Preserve zoom and price scale
- **WHEN** the user activates `Go to latest bar` after browsing history
- **THEN** the newest loaded bar is visible at the right edge while horizontal bar spacing and price-scale settings remain unchanged

#### Scenario: Use loaded data only
- **WHEN** the user activates `Go to latest bar` with a datafeed
- **THEN** the chart uses the newest loaded bar without requesting future history

### Requirement: Synchronize and control go-to-latest requests
When `syncTimeScale` is enabled, activating `Go to latest bar` SHALL broadcast the resulting visible UTC range to visible sibling panels. With a controlled `visibleTimeRange`, the chart SHALL report the requested range through `onVisibleTimeRangeChange` and keep displaying its prop until the parent updates it.

#### Scenario: Synchronize latest-bar navigation
- **WHEN** a visible chart activates `Go to latest bar` with `syncTimeScale` enabled
- **THEN** visible sibling panels request the resulting UTC range while retaining their own price scales

#### Scenario: Respect controlled visible range
- **WHEN** a controlled chart activates `Go to latest bar`
- **THEN** it reports the latest-range request and continues displaying the current prop until it changes

### Requirement: Apply an external visible time range
`TradingChart` SHALL accept optional `visibleTimeRange` as a UTC millisecond range. When the range maps to loaded bars, the chart SHALL apply it after data and plot geometry are ready. Prop changes SHALL NOT trigger `onVisibleTimeRangeChange`. Unmappable ranges SHALL leave the current or default view unchanged without fetching history.

#### Scenario: Apply an external range
- **WHEN** the parent supplies or changes `visibleTimeRange` and loaded bars cover it
- **THEN** the chart displays that UTC time window without reporting the prop update as a user change

#### Scenario: Requested range is not covered
- **WHEN** the current loaded bars cannot map the requested `visibleTimeRange`
- **THEN** the chart keeps its current or default view and makes no history request

### Requirement: Report visible time range requests
`TradingChart` SHALL accept optional `onVisibleTimeRangeChange`. Without `visibleTimeRange`, it SHALL update locally and report viewport changes. With a controlled range prop, user and grid-sync requests SHALL report the requested UTC range and the displayed window SHALL remain at the prop until it changes.

#### Scenario: Request a controlled pan or zoom
- **WHEN** the user pans or zooms while `visibleTimeRange` is supplied
- **THEN** `onVisibleTimeRangeChange` receives the requested UTC range and the display waits for the parent prop update

#### Scenario: Observe an uncontrolled viewport
- **WHEN** the parent supplies only `onVisibleTimeRangeChange` and the user pans or zooms
- **THEN** the chart updates locally and reports the new visible UTC range

#### Scenario: Receive a synchronized grid range
- **WHEN** a controlled chart receives a time range through `syncTimeScale`
- **THEN** it reports the requested range and keeps displaying its prop until the parent updates it

### Requirement: 图例

绘图区左上角 SHALL 显示图例。标题行依次为：品种首字母的圆形标识、品种名称、周期、交易所或数据来源名称；其右侧同一行显示 O、H、L、C 四个价格以及相对前一根 K 线收盘价的涨跌额与涨跌幅；第二行显示成交量。数值 SHALL 跟随十字光标所指的 K 线，指针不在绘图区时显示最后一根 K 线；四个价格、涨跌与成交量 SHALL 按该 K 线的涨跌使用上涨色或下跌色，成交量使用紧凑格式（K、M、B）。标题行中的周期 SHALL 与顶栏周期按钮显示一致，激活后打开同一周期菜单。品种代码、名称与来源分别取自 `symbol`（默认 `DEMO`）、`symbolDescription`（默认 `Demo`）与 `exchange`（默认 `Synthetic`）。显式行情源生效时，未指定的名称与来源 SHALL 改用当前解析结果中的 `description` 和 `exchange`，解析完成前不展示旧品种或虚构的名称和来源。

#### Scenario: 默认显示最后一根

- **WHEN** 传入三根 K 线渲染
- **THEN** 图例的 O、H、L、C 为第三根 K 线的数值，成交量为第三根的成交量，涨跌相对第二根的收盘价

#### Scenario: 跟随十字光标

- **WHEN** 指针移到第二根 K 线上
- **THEN** 图例改为显示第二根 K 线的数值，涨跌相对第一根的收盘价

#### Scenario: 数值着色

- **WHEN** 所指 K 线的收盘价不低于开盘价
- **THEN** 图例的价格、涨跌与成交量数值使用上涨色，否则使用下跌色

#### Scenario: 图例周期联动

- **WHEN** 在顶栏把周期切换为 `5m`
- **THEN** 图例标题行的周期显示为 `5m`

#### Scenario: 元数据逐项覆盖

- **WHEN** 行情源解析 `X` 得到名称 `Example`、交易所 `EX`，仅显式指定 `exchange="Local"`
- **THEN** 顶栏与可访问名称仍使用 `X`，图例显示 `Example` 和 `Local`

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、Horizontal Ray、垂直线、Cross line、Extended line 和射线类型菜单，几何形状入口打开矩形、椭圆、平行通道、Andrews' Pitchfork 与 Gann Box 类型菜单。Fibonacci retracement、Fibonacci Fan、Fibonacci Arcs、Fibonacci Circles、Fibonacci Spiral、Fibonacci Wedge、Gann Fan、Fibonacci Channel、Fibonacci Time Zones 与 Trend-Based Fib Extension SHALL 各自提供独立的绘图入口。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏的工具按原有顺序出现，对象树可用，其余未纳入首批的绘图工具不可用

#### Scenario: 收起与展开
- **WHEN** 激活收起按钮后再次激活展开按钮
- **THEN** 工具栏先不再渲染，再次激活后恢复

#### Scenario: 打开对象树
- **WHEN** 激活对象树
- **THEN** 打开对象树对话框；无对象时显示空状态

#### Scenario: 选择绘图类型
- **WHEN** 激活趋势线入口并选择 Ray
- **THEN** 菜单关闭，Ray 模式成为活动工具并显示激活状态

#### Scenario: 选择 Horizontal Ray
- **WHEN** 激活趋势线入口并选择 Horizontal Ray
- **THEN** 菜单关闭，Horizontal Ray 模式成为活动工具并显示激活状态

#### Scenario: 选择垂直线
- **WHEN** 激活趋势线入口并选择 Vertical line
- **THEN** 菜单关闭，Vertical line 模式成为活动工具并显示激活状态

#### Scenario: 选择交叉线
- **WHEN** 激活趋势线入口并选择 Cross line
- **THEN** 菜单关闭，Cross line 模式成为活动工具并显示激活状态

#### Scenario: 选择延长线
- **WHEN** 激活趋势线入口并选择 Extended line
- **THEN** 菜单关闭，Extended line 模式成为活动工具并显示激活状态

#### Scenario: 选择平行通道
- **WHEN** 激活几何形状入口并选择 Parallel Channel
- **THEN** 菜单关闭，Parallel Channel 模式成为活动工具并显示激活状态

#### Scenario: 选择 Trend-Based Fib Extension
- **WHEN** 激活 Trend-Based Fib Extension 工具按钮
- **THEN** 工具进入三点绘图模式并显示激活状态

#### Scenario: 选择 Fibonacci Channel
- **WHEN** 激活 Fibonacci Channel 工具按钮
- **THEN** 工具进入三点绘图模式并显示激活状态

#### Scenario: 选择 Gann Fan
- **WHEN** 激活 Gann Fan 工具按钮
- **THEN** 工具进入双点绘图模式并显示激活状态

#### Scenario: 选择 Gann Box
- **WHEN** 激活几何形状入口并选择 Gann Box
- **THEN** 菜单关闭，Gann Box 模式成为活动工具并显示激活状态

#### Scenario: 选择 Fibonacci Arcs
- **WHEN** 激活 Fibonacci Arcs 工具按钮
- **THEN** 工具进入双点绘图模式并显示激活状态

#### Scenario: 选择 Fibonacci Circles
- **WHEN** 激活 Fibonacci Circles 工具按钮
- **THEN** 工具进入双点绘图模式并显示激活状态

#### Scenario: 选择 Fibonacci Spiral
- **WHEN** 激活 Fibonacci Spiral 工具按钮
- **THEN** 工具进入双点绘图模式并显示激活状态

#### Scenario: 选择 Fibonacci Wedge
- **WHEN** 激活 Fibonacci Wedge 工具按钮
- **THEN** 工具进入双点绘图模式并显示激活状态

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

### Requirement: 底栏
绘图区下方 SHALL 有高 38px 的底栏，顶部有 1px 分隔线。左侧依次为范围标签 `5y`、`1y`、`6m`、`3m`、`1m`、`5d`、`1d` 和可用的日期跳转按钮；右侧依次显示当前时区、Session 模式、分隔线、百分比、对数和自动缩放。Timezone SHALL 打开可搜索的时区选择器；Session SHALL 打开 Regular/Extended 单选菜单。当前选择以文字和无障碍状态呈现。

#### Scenario: 底栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 底栏按现有顺序显示 7 个范围标签、跳转、当前时区、Regular/Extended 或 All hours、`%`、`log` 与 `auto`

#### Scenario: 日期跳转入口
- **WHEN** 激活日期跳转按钮
- **THEN** 打开日期与时间输入对话框

#### Scenario: 范围标签提示
- **WHEN** 查看底栏 `1d` 标签
- **THEN** 其悬停提示为 `1 day in 1 minute intervals`

### Requirement: 全屏
顶栏的全屏按钮 SHALL 让图表根元素进入或退出全屏；进入后按钮提示变为
`Exit full screen`，并跟随系统的全屏状态变化（如按 Escape 退出后按钮恢复）。
运行环境不支持全屏时，该按钮 SHALL 不可用。

#### Scenario: 进入与退出全屏
- **WHEN** 激活全屏按钮
- **THEN** 根元素被请求进入全屏，按钮提示变为 `Exit full screen`；再次激活则退出全屏

#### Scenario: 跟随系统全屏状态
- **WHEN** 图表处于全屏时按下 Escape
- **THEN** 按钮提示恢复为 `Enter full screen`

#### Scenario: 环境不支持全屏
- **WHEN** 在不支持 Fullscreen API 的环境渲染
- **THEN** 全屏按钮带有 `aria-disabled="true"`

### Requirement: 样式菜单和受控选择
顶栏样式按钮 SHALL 显示当前图标与可访问名称，使用统一键盘菜单和单选语义，依次提供 `bars`、`candles`、`hollowCandles`、`hlcBars`、`line`、`lineWithMarkers`、`stepLine`、`area`、`hlcArea`、`baseline`、`columns`、`highLow`、`heikinAshi`、`lineBreak`、`renko`、`kagi`、`pointAndFigure`、`range`。导出对应联合类型 `ChartStyle`。`chartStyle` 优先于仅初始化使用的 `defaultChartStyle`。选择后关闭菜单并调用可选的 `onChartStyleChange`，受控时等待属性更新。

#### Scenario: 默认和外部数据
- **WHEN** 使用外部数据打开样式菜单且未指定样式
- **THEN** 18 项中只有普通蜡烛选中，焦点位于该项

#### Scenario: 键盘切换
- **WHEN** 初始样式为 `line`，打开菜单后按向下键和回车
- **THEN** 切换到 `lineWithMarkers`，按钮和绘图区名称反映新样式，焦点回到按钮

#### Scenario: 受控模式
- **WHEN** `chartStyle` 为 `bars` 时选择 `area`
- **THEN** 回调收到 `area` 一次，属性更新前仍展示 `bars`

#### Scenario: 选择 Renko 样式
- **WHEN** 在样式菜单选择 `renko`
- **THEN** 菜单关闭、图表绘制 Renko 砖块，样式按钮显示 Renko 且后续布局可保存该样式

#### Scenario: 选择 Kagi 样式
- **WHEN** 在样式菜单选择 `kagi`
- **THEN** 图表绘制 Kagi 走势，样式按钮显示 Kagi 且后续布局可保存该样式

#### Scenario: 选择 Point & Figure 样式
- **WHEN** 在样式菜单选择 `pointAndFigure`
- **THEN** 图表绘制 X/O 列，样式按钮显示 Point & Figure 且后续布局可保存该样式

#### Scenario: 选择 Range 样式
- **WHEN** 在样式菜单选择 `range`
- **THEN** 图表绘制 Range bars，样式按钮显示 Range 且后续布局可保存该样式

### Requirement: ATR-based Renko brick construction
For each valid source bar, Renko SHALL derive a box size from the simple mean True Range of up to the latest 14 valid source bars ending there. A same-direction close move SHALL create one wickless brick per complete box; a reversal SHALL require a move of at least two boxes. Brick OHLC SHALL equal its box endpoints. Source bars SHALL remain unchanged.

#### Scenario: Renko continuation and reversal
- **WHEN** closes cross complete ATR box thresholds in the current direction or cross two boxes in the opposite direction
- **THEN** continuation bricks are added for each box and a reversal begins one box beyond the previous close

#### Scenario: Renko warmup and flat history
- **WHEN** fewer than 14 valid bars are available or the resulting box size is zero/non-finite
- **THEN** available valid ranges determine the size; a bar without a positive box size creates no bricks and raw source bars remain available

### Requirement: Renko source-time and volume alignment
Renko SHALL omit source intervals without bricks and assign each generated brick a uniquely increasing timestamp. Bricks from one source bar SHALL be distributed in order after the preceding source time and through that bar's time; its last brick SHALL retain the exact source time. Volume from omitted bars SHALL carry forward and be divided among the next generated bricks without duplication. Indicators SHALL use raw source OHLCV and align at the source-time brick.

#### Scenario: Multiple bricks from one source bar
- **WHEN** one source close crosses several box thresholds
- **THEN** each brick has a unique increasing time within that source interval and the final brick keeps the source timestamp

#### Scenario: Carry volume through bars without bricks
- **WHEN** source bars do not cross a box threshold before a later bar creates bricks
- **THEN** their accumulated volume is allocated across those bricks exactly once, while indicator inputs remain the original source bars

### Requirement: Line Break chart style
Line Break SHALL 使用固定三线反转规则，根据源 bar 的收盘价生成无影线的线形蜡烛。上涨趋势在收盘价高于最近生成线时延续；收盘价严格低于最近三根生成线收盘价的最低值时反转。下跌趋势对称处理。未生成新线的源时间槽 SHALL 保持在时间轴位置但不绘制价格 bar，其成交量累计至下一根生成线。指标仍按原始源 OHLCV 计算。

#### Scenario: Line Break continuation and reversal
- **WHEN** 收盘价延续当前方向，或反向突破最近三根生成线的极值
- **THEN** 生成一根以最近生成线收盘价为开盘、当前收盘价为收盘且高低限于实体的线；小于或等于反转阈值的未突破反向值不生成线

#### Scenario: Line Break skipped source bars
- **WHEN** 一个源 bar 未触发延续或反转线
- **THEN** 该时间位置不绘制价格 bar，保留源时间槽，并将该 bar 成交量累计到下一根生成线

#### Scenario: Line Break series alignment
- **WHEN** 切换 Line Break 样式、平移或缩放图表
- **THEN** 时间轴、光标、绘图锚点和指标均保留源 bar 时间对齐，未生成线的位置显示为空槽

### Requirement: Kagi 反转阈值选项
`TradingChart` SHALL accept optional `kagiReversalPercent`，有效范围为 0.1–50；未提供或值无效时 SHALL 使用 1.0%。反转距离 SHALL 等于当前摆动极值收盘价绝对值的该百分比。该阈值只在 `chartStyle` 为 `kagi` 时生效。

#### Scenario: 使用 Kagi 默认反转阈值
- **WHEN** `chartStyle` 为 `kagi` 且未提供有效 `kagiReversalPercent`
- **THEN** 反转阈值为 1.0%

#### Scenario: 使用配置的 Kagi 反转阈值
- **WHEN** `kagiReversalPercent` 为范围内的有限数值
- **THEN** Kagi 走势按该百分比确认反向变动

### Requirement: Kagi 走势构造与源时间对齐
Kagi SHALL 仅根据有效源收盘价跟踪方向和摆动极值。上涨腿收盘价创新高时延伸；收盘价从极值回撤达到反转阈值时转为下跌腿，反向对称。路径 SHALL 由沿价格方向的竖直腿与以转向源时间定位的水平连接构成；上涨腿突破前一摆动高点时切换为粗线，下降腿跌破前一摆动低点时切换为细线。无效收盘价不得改变摆动状态；源 bar 时间槽 SHALL 保持可用于时间轴和交互对齐。

#### Scenario: Kagi 趋势延伸与阈值反转
- **WHEN** 收盘价延伸当前趋势，或从当前极值反向移动达到配置阈值
- **THEN** 当前腿更新或在确认转向的源 bar 时间开始相反方向的 Kagi 腿

#### Scenario: Kagi Yang/Yin 线宽切换
- **WHEN** 上涨腿突破前一摆动高点或下降腿跌破前一摆动低点
- **THEN** Kagi 线分别切换为粗线或细线

#### Scenario: Kagi 保留源数据与交互时间
- **WHEN** 切换为 Kagi、移动 crosshair 或切换指标
- **THEN** Kagi 走势按源时间对齐，源 OHLCV、Datafeed 请求和指标计算输入保持不变

### Requirement: Point & Figure box size and reversal options
`TradingChart` SHALL accept optional `pointAndFigureBoxSizePercent` and `pointAndFigureReversalBoxes`. Box-size percent SHALL be a finite value from 0.1 to 50, default 1.0; reversal boxes SHALL be an integer from 2 to 10, default 3. Invalid values SHALL use their defaults. The box size SHALL be fixed for the series and equal the absolute first valid close multiplied by the box-size percent.

#### Scenario: Use default Point & Figure parameters
- **WHEN** `chartStyle` is `pointAndFigure` and both parameters are omitted
- **THEN** the series uses a 1% box size and three-box reversal

#### Scenario: Normalize invalid Point & Figure parameters
- **WHEN** either parameter is non-finite or outside its supported range
- **THEN** only that parameter falls back to its default

#### Scenario: No positive box size
- **WHEN** the first valid close is zero or the calculated box size is not positive and finite
- **THEN** no invalid Point & Figure columns or price geometry are produced

### Requirement: Point & Figure X/O column growth
Point & Figure SHALL derive columns from valid source closes on a box grid anchored at the first valid close. A rising X column SHALL add one X for each complete box crossed upward; a falling O column SHALL add one O for each complete box crossed downward.

#### Scenario: Extend a rising X column
- **WHEN** a source close crosses multiple complete boxes above the current X-column high
- **THEN** one X is added at every crossed box level in the current column

#### Scenario: Extend a falling O column
- **WHEN** a source close crosses multiple complete boxes below the current O-column low
- **THEN** one O is added at every crossed box level in the current column

### Requirement: Point & Figure reversal columns
Point & Figure SHALL start an opposite column only after the close reverses by the configured number of boxes. The new column SHALL begin one box beyond the prior column extreme and continue through all complete boxes reached by that close.

#### Scenario: Reverse an X column to O
- **WHEN** a source close moves down by at least the configured reversal-box count from the X-column high
- **THEN** a new O column begins one box below the prior high and continues down through complete boxes reached by the close

#### Scenario: Reverse an O column to X
- **WHEN** a source close moves up by at least the configured reversal-box count from the O-column low
- **THEN** a new X column begins one box above the prior low and continues up through complete boxes reached by the close

### Requirement: Point & Figure source-close decisions
Point & Figure SHALL make box and reversal decisions from source closes only and SHALL NOT infer the order of intrabar high/low movements. A source close that does not cross a complete box threshold SHALL NOT add a box or change the current column.

#### Scenario: Ignore source bars without a complete box
- **WHEN** a source close does not cross a complete box threshold
- **THEN** no X/O mark is added and the current column direction remains unchanged

### Requirement: Point & Figure rendering and source alignment
Point & Figure SHALL render each X/O box in an evenly spaced column slot. Each column SHALL retain the UTC time of the source bar that last added a box; crosshair and callbacks SHALL map a selected column to its underlying source bar. Source volume SHALL accumulate into the active column and be counted once; indicator calculation SHALL continue to use the original source OHLCV.

#### Scenario: Render X/O columns with source-time mapping
- **WHEN** the chart displays one rising and one falling Point & Figure column
- **THEN** X and O marks occupy separate equal-width columns and each column maps to its source-bar time

#### Scenario: Preserve source volume and indicators
- **WHEN** Point & Figure combines several source bars into a column
- **THEN** column volume includes each source bar once and indicator inputs remain unchanged source OHLCV

### Requirement: Range bar size option
`TradingChart` SHALL accept optional `rangeBarSizePercent`. The value SHALL be finite and in 0.1–50, defaulting to 1.0; invalid values SHALL use the default. The fixed span SHALL equal the absolute first valid close multiplied by the configured percentage.

#### Scenario: Use the default Range span
- **WHEN** `chartStyle` is `range` and `rangeBarSizePercent` is omitted
- **THEN** Range uses a fixed span equal to 1% of the first valid close

#### Scenario: Normalize an invalid Range span
- **WHEN** `rangeBarSizePercent` is non-finite or outside 0.1–50
- **THEN** Range uses the 1% default

#### Scenario: No positive Range span
- **WHEN** the first valid close is zero or the calculated span is not positive and finite
- **THEN** no invalid Range bars or price geometry are produced

### Requirement: Range bar construction
Range SHALL derive wickless bars from valid source closes on a fixed span grid. Each complete span crossed from the last generated close SHALL create one Range bar whose open/close are adjacent grid levels and whose high/low equal those endpoints. A source close crossing several spans SHALL create one bar per span; direction changes SHALL require no extra reversal boxes. Intrabar high/low order SHALL NOT be inferred.

#### Scenario: Create several Range bars from one source close
- **WHEN** a source close crosses multiple complete spans from the last generated close
- **THEN** one Range bar is generated per complete span in the direction of movement

#### Scenario: Reverse after one complete span
- **WHEN** a source close moves one complete span opposite the last generated close
- **THEN** the next Range bar starts at that close and moves one span in the opposite direction

#### Scenario: Ignore an incomplete span
- **WHEN** a source close moves less than one complete span from the last generated close
- **THEN** no Range bar is generated and the last generated close remains the threshold reference

### Requirement: Range time, volume and indicator alignment
Range bars SHALL have unique increasing UTC timestamps; multiple bars from one source bar SHALL be distributed after the preceding source time, with the final generated bar retaining the exact source time. Source intervals with no Range bar SHALL be omitted and their volume carried forward. Accumulated source volume SHALL be allocated across generated bars exactly once; indicator calculation SHALL continue using original source OHLCV.

#### Scenario: Preserve time and allocate volume through a multi-span move
- **WHEN** one source close crosses several spans after source intervals that generated no Range bars
- **THEN** generated timestamps are unique and ordered, the last bar keeps the source time, and carried volume is allocated once across generated bars

#### Scenario: Keep indicators on source data
- **WHEN** Range style is selected or the crosshair moves over a generated Range bar
- **THEN** indicator inputs remain raw source OHLCV and the interaction maps to its source time

### Requirement: 单根价格图形
组件 SHALL 支持 OHLC 棒（高低竖线、开左收右）、HLC 棒（省略左开）、空心蜡烛、高低价区间和收盘价柱。空心蜡烛收盘不低于开盘时空心，否则实心，颜色比较本收和前收，首根与开盘比较。高低价图用区间矩形并在空间足够时标注两端价格。价格柱从绘图区底部延伸至收盘，按与前收比较的方向着色，首根以开盘为参照。

#### Scenario: 跳空低开后上涨
- **WHEN** 前收 20，本期开 15、高 19、低 14、收 18
- **THEN** 空心蜡烛为下跌色空心，价格柱为下跌色，高低价区间从 14 到 19，HLC 无开盘横杠而 OHLC 有

### Requirement: 连续价格序列
组件 SHALL 用收盘价绘制折线、带逐点标记的折线、先水平后垂直的阶梯线、向底部渐隐的面积图、以可见价格中点为分界的双色基线图。HLC 面积图 SHALL 分别连接高、低、收并填充高收及收低之间区域。仅使用收盘的样式按可见收盘价定标，其余按显示高低定标。所有样式均限制在绘图区。

#### Scenario: 跨越基线
- **WHEN** 两个相邻收盘价分别为 10 和 20 且可见分界为 15
- **THEN** 线段交点两侧及其到基线的填充分别呈现对应颜色

#### Scenario: 单根和空数组
- **WHEN** 连续图只收到一根数据或空数组
- **THEN** 单根标出收盘位置，空数组清空序列，不出现无效坐标

### Requirement: 平均 K 线和状态联动
平均 K 线 SHALL 以原始四价均值为收盘，首开为原始开收均值，后续开盘为上一根平均 K 线的开收均值。取原高与新开收最大值为高、原低与新开收最小值为低。计算从完整序列首根开始，保留原时间和成交量。图例、涨跌、最新价、光标与价格轴 SHALL 使用同一显示序列。样式变更保留周期、范围高亮和时间窗口，主题或周期变更保留样式。

#### Scenario: 平均 K 线可复现
- **WHEN** 原始 OHLC 依次为 (10,16,8,14)、(15,18,13,16)，选择平均 K 线后平移
- **THEN** 第二根始终为 (12,18,12,15.5)，涨跌额为 +3.5，切回普通蜡烛后恢复原始数值

#### Scenario: 保留范围
- **WHEN** 激活 1d 并切换样式再切换主题
- **THEN** 1m 周期、时间窗口与 1d 高亮不变，新样式应用对应主题

### Requirement: 价格模式与读数

四种模式 SHALL 互斥。常规按价格线性定位，对数按等比等距定位，二者标注价格。百分比和指数化到 100 以首根可见显示收盘价为基准，分别显示相对涨跌百分比和价格比值的 100 倍，窗口移动后更新基准。全部样式的刻度、最新价、光标轴标签和图形位置 SHALL 使用同一模式，图例保留显示序列的原单位。最新收盘水平线与其价格轴标签 SHALL 可通过 Scales 设置显示或隐藏，并独立于图例的最新价格读数；该 guide 默认显示。基准非正时两种相对模式不可用，可见定标价格含非正值时对数不可用。当前模式失效时 SHALL 恢复常规自动轴。

#### Scenario: 相对读数

- **WHEN** 首根可见收盘为 80，最新收盘为 100，光标横线经过最新收盘
- **THEN** 百分比模式两处轴标签均为 25%，指数化模式均为 125，图例收盘始终为 100

#### Scenario: 对数间距

- **WHEN** 对数轴显示 10、100、1000 三个价格
- **THEN** 100 位于另两个价格的纵向中点，光标在此读出 100

#### Scenario: 数据边界

- **WHEN** 对数模式下数据变为收盘全为零的折线
- **THEN** 恢复常规自动轴，三种特殊模式不可选，零价居中，清空数据后无价格标签或无效坐标

#### Scenario: 隐藏最新收盘线和轴标签
- **WHEN** 在 Scales 设置关闭 Show last price line
- **THEN** 主图 latest-close guide 和对应轴标签隐藏，图例中的最新价格与涨跌读数仍显示

#### Scenario: 恢复最新收盘线和轴标签
- **WHEN** 在 Scales 设置重新开启 Show last price line
- **THEN** 主图 guide 与轴标签按当前价格模式和最新收盘值重新显示

### Requirement: Persist last-price line visibility in chart layouts
The latest-price guide visibility SHALL be stored in chart layouts. Layouts that omit the field SHALL load with the guide enabled.

#### Scenario: Save and restore a hidden latest-price guide
- **WHEN** the user hides the guide and saves a chart layout, then loads the layout
- **THEN** the guide and its axis tag remain hidden while legend latest-price values remain available

#### Scenario: Load an older layout
- **WHEN** the user loads a layout saved before last-price-line visibility was supported
- **THEN** the latest-price guide is visible

### Requirement: 纵向自动适配与手动缩放

自动轴 SHALL 随可见窗口按当前样式的收盘或高低范围适配。关闭自动后冻结价格范围，时间平移与缩放保留该范围。价格轴主键纵拖 SHALL 进入手动状态，围绕当前轴中点上拖缩小跨度、下拖扩大跨度。释放或取消后停止缩放。开启自动、双击价格轴或改变模式、数据、周期、样式 SHALL 重新自动适配。主题切换保留轴状态。

#### Scenario: 冻结与重新适配

- **WHEN** 关闭自动并平移到更高价的时间段
- **THEN** 常规刻度范围保持不变，重新开启自动后新价格范围完整可见

#### Scenario: 轴上拖动与复位

- **WHEN** 选中 1d，倒置左侧对数轴后上拖该轴再双击
- **THEN** 上拖时跨度缩小且自动关闭，双击恢复自动，始终保持左侧、倒置、对数、时间窗口和 1d 高亮

### Requirement: 价格轴菜单与底栏联动

仅在当前价格轴区域右键时 SHALL 替换浏览器菜单，在指针旁视口内打开 `menu`，聚焦轴入口按 Shift+F10 也能打开。菜单依次提供自动、倒置两个复选项，常规、百分比、指数化到 100、对数四个单选项，以及移至另一侧的命令。使用 `menuitemcheckbox`、`menuitemradio` 和 `aria-checked`，打开时聚焦当前模式，沿用下拉菜单的键盘、互斥和关闭行为。底栏 `%`、`log` SHALL 切换对应模式，再按回常规，`auto` 独立切换自动。按钮 `aria-pressed` 与菜单同步，使用外部数据时也可操作。

#### Scenario: 两个入口同步

- **WHEN** 传入正价外部数据，按 `%` 再按 `log` 并右键价格轴
- **THEN** 仅对数模式选中，自动勾选，切到指数化后 `%` 与 `log` 均未按下

#### Scenario: 键盘返回与命中

- **WHEN** 价格轴移至左侧，在轴入口按 Shift+F10 再按 Escape
- **THEN** 菜单关闭且焦点回到轴入口，右键原右轴位置不会触发价格轴菜单

### Requirement: Chart body context menu
右键点击价格或指标绘图区（不含价格轴和时间轴）SHALL 抑制浏览器原生菜单，并在指针附近打开可访问的 `menu`。菜单 SHALL 提供 Reset chart view、Export chart data、Add price alert、Manage price alerts、Add text note、Object tree、Settings、Hide all drawings 和 Remove all drawings；Add price alert 在没有主图数据、指针不在主价格窗格或 Bar Replay 活跃时不可用。Manage price alerts 在没有提醒时不可用。

#### Scenario: Open at pointer in the plot
- **WHEN** 在主价格或指标绘图区右键
- **THEN** 浏览器菜单被抑制，图表上下文菜单在指针附近视口范围内打开并聚焦首个可用项

#### Scenario: Reset chart view
- **WHEN** 在上下文菜单选择 Reset chart view
- **THEN** 水平视野回到默认范围并清除范围预设和十字光标，数据、周期、样式、指标、绘图与价格轴设置保持不变

#### Scenario: Start text note
- **WHEN** 选择 Add text note
- **THEN** 菜单关闭并进入 Text 绘图模式，后续在价格绘图区点击打开文字编辑器

#### Scenario: Open chart dialogs
- **WHEN** 选择 Object tree 或 Settings
- **THEN** 上下文菜单关闭并打开对应对话框

#### Scenario: Toggle and remove drawings
- **WHEN** 选择 Hide all drawings，或在有绘图时选择 Remove all drawings
- **THEN** 可见性复选项反映当前状态并切换显示；移除命令清空全部绘图对象及选择

#### Scenario: Empty drawings
- **WHEN** 当前没有绘图对象
- **THEN** Hide all drawings 和 Remove all drawings 不可用，且不会改变绘图状态

#### Scenario: Axis context menus and keyboard dismissal
- **WHEN** 在价格轴右键，或在绘图区菜单打开时按 Escape、方向键、Enter 或 Tab
- **THEN** 价格轴仍使用其专属菜单；图表菜单遵循统一键盘导航、关闭和焦点返回行为

#### Scenario: Create a price alert from the context menu
- **WHEN** 在有主图数据且不处于 Bar Replay 时，从主价格窗格位置选择 Add price alert
- **THEN** 上下文菜单关闭，并打开使用指针 raw price 的价格提醒表单

#### Scenario: Manage existing price alerts
- **WHEN** 存在价格提醒并选择 Manage price alerts
- **THEN** 上下文菜单关闭并打开提醒列表，可查看状态并移除提醒

### Requirement: Create a local price alert at a chart price
The chart context menu SHALL provide `Add price alert` when primary chart data is loaded. Selecting it SHALL use the raw price at the pointer and allow the user to choose crossing-up, crossing-down or either-direction behavior. The alert SHALL begin monitoring only after creation and SHALL not trigger from earlier loaded bars.

#### Scenario: Create an alert from the plot
- **WHEN** the user opens the chart context menu at a valid plot price and selects Add price alert
- **THEN** an alert is created at that raw price with the selected crossing direction

#### Scenario: No primary data
- **WHEN** no primary bars are loaded
- **THEN** Add price alert is unavailable

#### Scenario: Replay is active
- **WHEN** Bar Replay is active or waiting for a start bar
- **THEN** Add price alert is unavailable

### Requirement: Trigger local alerts on subsequent close crossings
An active alert SHALL trigger once when a subsequent primary bar close crosses its threshold in the configured direction. Crossing-up SHALL require the previous close to be below the threshold and the new close at or above it; crossing-down SHALL require the previous close above the threshold and the new close at or below it. Either-direction SHALL accept either crossing. A triggered alert SHALL remain visible with triggered status and SHALL not trigger again.

#### Scenario: Trigger upward and downward crossings
- **WHEN** a subsequent close crosses an alert threshold in its configured direction
- **THEN** the alert changes to triggered once and the chart announces the symbol, threshold and direction in an accessible live status

#### Scenario: Do not trigger without a crossing
- **WHEN** consecutive closes remain on the same side of the threshold, or equal it without entering from the required side
- **THEN** the alert remains active and no trigger message is announced

#### Scenario: Do not replay historical crossings
- **WHEN** an alert is created while loaded historical bars already lie beyond its threshold
- **THEN** it remains active until a subsequent close crosses from the required side

#### Scenario: Do not evaluate replay cursor movement
- **WHEN** Bar Replay changes its visible cursor bars
- **THEN** alerts do not trigger from replayed historical closes; on exit, active alerts resume from the current full-data latest close

### Requirement: Display and manage chart-local alerts
Active alerts SHALL draw a horizontal threshold line in the price plot and appear in an accessible alert manager with their price, direction and active/triggered status. Users SHALL be able to remove alerts. Alerts SHALL remain in memory only for the current chart instance and SHALL clear when its symbol or data source changes; they SHALL not be saved in chart layouts.

#### Scenario: View and remove an alert
- **WHEN** one or more alerts exist
- **THEN** the alert manager lists each alert's threshold, direction and status and permits removal

#### Scenario: Clear alerts on source change
- **WHEN** the chart changes symbol or data source
- **THEN** alerts from the prior instrument/source are removed

### Requirement: Report local price-alert trigger events
`TradingChart` SHALL accept optional `onPriceAlert`. When a local alert first transitions from active to triggered on a subsequent primary close crossing, the callback SHALL receive a `PriceAlertEvent` containing the alert id, current symbol, raw threshold price, crossing direction, triggering bar UTC time and raw primary bar. Each alert SHALL invoke the callback at most once. Historical bars, alert creation and Bar Replay cursor movement SHALL not invoke it.

#### Scenario: Report one local alert crossing
- **WHEN** a subsequent non-Replay primary close crosses an active alert threshold
- **THEN** `onPriceAlert` receives that alert's id, symbol, raw threshold, direction and raw triggering bar once

#### Scenario: Report multiple alerts from one close update
- **WHEN** one primary close crosses more than one active alert
- **THEN** `onPriceAlert` is called once for each newly triggered alert

#### Scenario: Ignore non-triggering events
- **WHEN** alerts are created, history loads, the close does not cross, or Bar Replay moves its cursor
- **THEN** `onPriceAlert` is not invoked

### Requirement: Export loaded chart data as CSV
The chart SHALL provide `Export chart data` from the plot context menu and Quick Search when primary bars are loaded. It SHALL download the currently loaded primary OHLCV bars at the selected interval and session as chronological CSV rows with the header `time,open,high,low,close,volume`; timestamps SHALL be ISO 8601 UTC. The filename SHALL identify the symbol and interval. Export SHALL use source bars before chart-style transformations.

#### Scenario: Export loaded primary bars
- **WHEN** the user selects Export chart data from either entry point
- **THEN** a CSV downloads with one row per currently loaded primary bar, UTC timestamps and a symbol/interval filename, without changing the chart

#### Scenario: Export during replay
- **WHEN** the user exports while Bar Replay is active
- **THEN** the CSV contains only source bars through the replay cursor and does not contain derived chart-style bars

#### Scenario: No loaded data
- **WHEN** the chart has no loaded primary bars
- **THEN** the context-menu command is disabled and Quick Search does not offer Export chart data

#### Scenario: Browser download failure
- **WHEN** the browser cannot create or download the CSV file
- **THEN** the chart reports an accessible export error and leaves chart state unchanged

### Requirement: Time axis context menu
Right-clicking inside the time-axis band SHALL suppress the browser menu and open the existing `Time scale` menu at the pointer. The menu SHALL provide Reset chart view and Go to date. Right-clicking elsewhere outside the price axis, time axis or data plot SHALL retain native browser behavior.

#### Scenario: Open on the time axis
- **WHEN** the user right-clicks the time-axis band
- **THEN** the browser menu is suppressed and the accessible Time scale menu opens near the pointer within the viewport

#### Scenario: Reset from the time-axis menu
- **WHEN** the user selects Reset chart view
- **THEN** the menu closes, the default horizontal view is restored, and the active range and crosshair are cleared without changing symbol, interval, style or price-scale settings

#### Scenario: Go to date from the time-axis menu
- **WHEN** the user selects Go to date
- **THEN** the menu closes and the existing Go to date dialog opens

#### Scenario: Preserve other context menus
- **WHEN** the user right-clicks the price axis or a data-plot area
- **THEN** the price-axis or chart-body context menu opens respectively, and the Time scale menu does not open

#### Scenario: Keyboard dismissal and touch
- **WHEN** the Time scale menu is open and the user navigates with arrow keys or presses Escape, or opens the menu with the existing time-axis long-press gesture
- **THEN** the shared menu keyboard behavior applies, Escape returns focus to the chart, and touch behavior remains available

### Requirement: 行情源与品种契约

包根 SHALL 公开 `Datafeed`、`DatafeedConfiguration`、`SymbolSearchResult`、`SymbolInfo`、`HistoryRequest`、`HistoryResult`，`TradingChartProps.datafeed` 可选。`onReady()` 异步声明 `baseInterval: '1m'`。`searchSymbols(query)` 异步返回含唯一 `symbol`、`description`、`exchange`、`type` 的候选数组，无匹配返回空数组。`resolveSymbol(symbol)` 异步返回上述字段及 `timezone`、`session`、可选的 `extendedSession`、`priceScale` 和 `minMove`；`timezone` SHALL 为有效 IANA 标识，`session` 与 `extendedSession` SHALL 为 `24x7` 或一个以上以分号分隔的 `HHmm-HHmm[:days]` 时段，`days` 使用 1=周日到 7=周六。未知 timezone 或不可解析 session 元数据不得拒绝品种解析：时区回退 UTC，非法 regular session 禁用过滤，非法/缺失 extended session 使 Extended-mode VWAP 回退本地日界；未知代码仍拒绝解析。组件 SHALL 在客户端就绪后以 `symbol`（默认 `DEMO`）直接解析，后续读写行情使用该结果。搜索入口保持禁用。

#### Scenario: 初始化与直接解析

- **WHEN** 仅提供行情源，服务端渲染后客户端挂载
- **THEN** 服务端不调用行情源，客户端等待就绪再解析 `DEMO`，不自动搜索，解析成功前不读取历史或订阅

#### Scenario: 解析失败

- **WHEN** 就绪或解析请求失败
- **THEN** 图表显示空序列，不请求历史、不订阅、不回退演示行情

#### Scenario: session 元数据回退
- **WHEN** 品种返回未知 timezone 或无法解析的 regular/extended session 字符串
- **THEN** 品种仍可显示；时区回退 UTC，非法 regular session 过滤禁用，非法 extended session 使 VWAP 使用本地日界 fallback

#### Scenario: extendedSession 被选择
- **WHEN** 品种提供有效 `extendedSession` 且用户切换到 Extended mode
- **THEN** 扩展时段数据保留，VWAP 使用扩展开盘时刻重置；切回 Regular mode 后 VWAP 使用 regular `session`

### Requirement: Report retryable Datafeed connection errors
When Datafeed readiness, symbol resolution or base-interval validation fails, the chart SHALL show an accessible non-modal connection error with a Retry action. It SHALL not request history, subscribe or substitute synthetic data until connection setup succeeds.

#### Scenario: Report a connection setup failure
- **WHEN** `onReady` or `resolveSymbol` rejects, or the resolved base interval is unsupported
- **THEN** the chart shows a connection error with Retry and issues no history request or subscription

### Requirement: Retry Datafeed connection setup
Activating Retry SHALL repeat readiness and resolution for the current symbol. A successful setup SHALL clear the connection error and start history loading/subscription; a failed retry SHALL keep the error and Retry action available.

#### Scenario: Retry connection successfully
- **WHEN** the user retries and the Datafeed becomes ready and resolves the current symbol
- **THEN** the connection error clears and the chart proceeds to history loading and subscription

#### Scenario: Retry connection fails again
- **WHEN** the retried Datafeed readiness or symbol resolution fails again
- **THEN** the connection error remains visible with Retry available and no history request is made

### Requirement: Minute history request window
`getBars(info, request)` SHALL return ascending unique finite OHLCV minute bars in `[from,to)` and earlier bars as needed to satisfy positive `countBack`. Timestamps SHALL use UTC milliseconds. `noData` SHALL mark the end of available history.

#### Scenario: 窗口和数量
- **WHEN** 请求 `[10:00,10:03)`、`countBack=4`，每分钟均有记录
- **THEN** 返回 09:59 至 10:02 四根，排除 10:03，若改为 `countBack=2` 则返回 10:00 至 10:02 三根

### Requirement: Minute history paging
The chart SHALL page backward to fill its default view or requested range, stop at history start, deduplicate pages and preserve the existing time anchor when prepending.

#### Scenario: 分页终点
- **WHEN** 连续触及左边界，前页尚未返回，随后返回带 `noData=true` 的非空末页
- **THEN** 仅发起一次以原最早分钟为排他上界的请求，合入末页后停止前取，不覆盖实时尾部

### Requirement: Invalid minute history page behavior
Rejected pages, out-of-order/duplicate/out-of-window bars, invalid minutes and empty pages with `noData=false` SHALL be rejected without merging or automatic retry. Existing bars SHALL remain, and valid live pushes SHALL continue to be accepted.

#### Scenario: 异常和空历史
- **WHEN** 历史拒绝、返回乱序、重复、越过排他上界、无效分钟或空页且 `noData=false`
- **THEN** 不合入该页、不循环重试，保留已显示的合法数据并可继续接收有效推送

### Requirement: Accept empty terminal Datafeed history
An empty page SHALL be valid only when `noData=true`; it SHALL stop history paging without creating a retryable history error.

#### Scenario: 有效空历史
- **WHEN** 初始请求返回 `{ bars: [], noData: true }`
- **THEN** 请求视为成功且历史分页停止，不显示加载错误或 synthetic data

#### Scenario: 已有历史后到达空末页
- **WHEN** 已加载合法 bars 后，较早的请求返回 `{ bars: [], noData: true }`
- **THEN** 保留已加载 bars 并停止前取，不显示错误或空历史状态

### Requirement: Accessible empty Datafeed history state
When an initial Datafeed history request returns an empty terminal page, the chart SHALL show an accessible non-retryable empty-history status. A valid live bar SHALL clear that status and become visible.

#### Scenario: Show an empty-history status
- **WHEN** a Datafeed resolves its initial history request with no bars and `noData=true`
- **THEN** the chart shows `No chart history is available` as a status and provides no Retry action

#### Scenario: Live data arrives after empty history
- **WHEN** a valid live bar arrives after an empty-history response
- **THEN** the chart displays the bar and clears the empty-history status

### Requirement: Datafeed history error feedback and retry
When a Datafeed `getBars` request rejects or returns an invalid history page, the chart SHALL show an accessible non-modal error message and a Retry action. Valid bars already loaded SHALL remain visible and interactive; no synthetic/demo data SHALL replace the failed result. The error SHALL clear after a successful retry.

#### Scenario: Report an initial history failure
- **WHEN** the initial `getBars` request rejects or returns an invalid page
- **THEN** the chart shows an accessible history error with Retry and does not substitute synthetic data

#### Scenario: Preserve partial history after a page failure
- **WHEN** a later history page fails after valid bars are loaded
- **THEN** existing bars remain visible and the chart displays an accessible retryable error

#### Scenario: Retry a failed history page
- **WHEN** the user activates Retry and `getBars` returns a valid page
- **THEN** the requested bars are merged, the error clears and normal paging may resume without duplicate bars

#### Scenario: Keep a failed retry visible
- **WHEN** a retry request rejects or returns another invalid page
- **THEN** the error remains visible with Retry available and loaded valid bars remain unchanged

### Requirement: 分钟汇总与日历边界

行情源模式 SHALL 将同一份一分钟数据按现有 16 种 `Interval` 汇总。日内周期从 UTC 午夜按周期长度划分，日从午夜开始，周从周一开始，1、3、6、12 月从当年一月起按自然月分组。Regular/Extended 选择 SHALL 在分钟汇总前应用：Regular 只保留 Exchange timezone 下匹配 session 的分钟，Extended 保留 feed 提供的全部分钟。各桶左闭右开，以桶起点标时，取最早开盘、最高、最低、最后收盘与成交量之和。只汇总已有分钟，不补空桶，分页落在同一桶的记录 SHALL 合并为一根；session 筛选不得改变 UTC 桶边界，缺少有效 session 时保留全部分钟。

#### Scenario: 跨页和跳空

- **WHEN** `5m` 下两页分别包含 10:01 的 `(10,13,9,12,4)` 与 10:04 的 `(12,15,11,14,6)`，下一条在 10:10
- **THEN** 10:00 桶为 `(10,15,9,14,10)`，其后只有 10:10 桶

#### Scenario: 跨月和跨年

- **WHEN** 汇总 2023 年最后一分钟与 2024 年第一分钟
- **THEN** 周线分别起于 12 月 25 日和 1 月 1 日，季度线分别起于 10 月 1 日和 1 月 1 日，年线分别起于两年元旦

#### Scenario: Regular 分钟过滤后汇总
- **WHEN** Exchange timezone 下有效 session 为 `0930-1600:23456`，并将图表设为 Regular
- **THEN** 仅 09:30 至 15:59 的有效分钟参与 UTC 分桶，盘前盘后分钟不改变桶的 OHLCV

### Requirement: 显示时区选择
图表 SHALL 提供 UTC、Exchange 和运行环境支持的 IANA 时区选择。行情源模式默认选择 Exchange 的 `SymbolInfo.timezone`；静态或内置数据默认 UTC。选择器可搜索，并列出有效 IANA 时区。Timezone 设置属于图表实例；选择 Exchange 随 symbol 元数据变化，显式 IANA/UTC 选择在 symbol 切换后保留。时区变化只重绘时间刻度和时间标签，不请求行情或改变底层时间戳、周期汇总、价格/指标/绘图锚点及 Go To 的 UTC 解释。

#### Scenario: Exchange 默认时区
- **WHEN** 行情源解析到 `America/New_York` 且用户没有显式时区选择
- **THEN** 时间轴和光标时间按该区显示；图例品种元数据保持不变

#### Scenario: IANA 选择和搜索
- **WHEN** 在时区选择器搜索并选择 `Asia/Tokyo`
- **THEN** 按东京当地时间更新轴标签，设置留在当前图表实例

#### Scenario: UTC 与 Go To
- **WHEN** 显示时区切换至 `Europe/London` 并打开 Go To
- **THEN** 时间轴按伦敦时区显示，Go To 仍以 UTC 输入和定位

#### Scenario: 夏令时歧义
- **WHEN** 选中具有重复本地时刻的 DST 日期
- **THEN** 时间轴标签附带时区缩写或偏移，使两个不同 UTC 时刻可区分

### Requirement: Regular 与 Extended 时段
行情源具有有效非 `24x7` regular session 时 SHALL 默认使用 Regular 模式并允许切换 Extended。Regular 仅显示 `session` 内分钟；Extended 在存在有效非 `24x7` `extendedSession` 时仅显示其 schedule 内分钟，否则显示 feed 返回的全部分钟。两种 schedule 均按 `SymbolInfo.timezone` 解释，且不合成行情。切换模式 SHALL 本地重新过滤并汇总，不重新请求或订阅；视野尽可能保持原 UTC 范围，指标按过滤后的数据重算。静态数据、`24x7` 或不可解析 regular session 显示 All hours 且不启用过滤。

#### Scenario: Regular 默认与盘前盘后
- **WHEN** 行情源提供有效常规时段并返回常规及盘前分钟
- **THEN** 默认 Regular 只显示并汇总常规 session 分钟

#### Scenario: Extended 显示所有可用分钟
- **WHEN** 在缺少或带无效 `extendedSession` 的有效 session 品种上选择 Extended
- **THEN** regular、盘前和盘后 feed 分钟都可见；不生成 feed 未提供的分钟

#### Scenario: Extended 遵循扩展时段
- **WHEN** `extendedSession` 为 `0400-2000:23456`，feed 返回 03:59、04:00、19:59 与 20:00 的分钟，并选择 Extended
- **THEN** 只显示 04:00 和 19:59 分钟，不生成缺失行情

#### Scenario: 时区独立于交易日历
- **WHEN** 选择 `Asia/Tokyo` 显示，同时品种 Exchange timezone 为 `America/New_York` 且切换 Regular 或 Extended
- **THEN** 时间标签使用东京时区，而对应 regular 或 extended schedule 仍按纽约本地时间过滤

#### Scenario: 时段切换本地重算
- **WHEN** 在已载入历史且已订阅的品种上切换 Regular 与 Extended
- **THEN** 两种 schedule 的分钟从已保留 source data 本地重新汇总，不新增历史请求或实时订阅

#### Scenario: 24x7 与静态数据
- **WHEN** 使用 `session="24x7"` 或静态 `data`
- **THEN** Session 显示 All hours 且不可用，数据不被过滤

### Requirement: 实时快照和订阅归属

`subscribeBars(info, onBar, subscriberId)` SHALL 按唯一字符串标识投递完整一分钟快照。相同最新分钟替换整根，更晚分钟追加，旧分钟和非法快照忽略。历史与推送交错时同分钟以实时值为准。组件 SHALL 在行情源、品种、实际周期变化、改用其他来源或卸载时使旧请求和回调失效，对每个已建立订阅以原标识调用一次 `unsubscribeBars(subscriberId)`。共享行情源的各图独立退订。

#### Scenario: 同分钟修订

- **WHEN** 上述 10:04 分钟在仍为最新时被更新为 `(12,13,11,12,2)`，随后推送 10:03 和 10:05
- **THEN** 10:00 桶变成 `(10,13,9,12,6)`，10:03 被忽略，10:05 另起一桶

#### Scenario: 切换竞态

- **WHEN** 快速从 A 切至 B 再切回 A，旧解析、历史、失败或推送最后到达
- **THEN** 只有最后一次 A 可以更新数据和元数据，旧解析不得建立新订阅，另一图的订阅不受影响

### Requirement: Report Datafeed live stream status
`subscribeBars` SHALL accept an optional fourth status callback reporting `connected` or `disconnected`. A synchronous subscription throw SHALL be treated as disconnected. Existing implementations without the callback SHALL remain compatible; a subscription call that returns normally SHALL be treated as connected.

#### Scenario: Report stream status with and without callback
- **WHEN** a Datafeed reports stream status through the callback, or an existing implementation returns without providing it
- **THEN** the chart reflects the reported status, or treats a normal return as connected

### Requirement: Retry a disconnected Datafeed stream
When the primary live stream is disconnected, the chart SHALL show an accessible non-modal warning and a Retry live updates action. Loaded bars SHALL remain visible. Retry SHALL replace the current subscription for the same symbol without re-requesting history, use a new unique subscriber id, and ignore stale status events from the replaced subscription.

#### Scenario: Show stream disconnection without hiding history
- **WHEN** the active Datafeed reports `disconnected` or `subscribeBars` throws
- **THEN** the chart shows a retry action and retains loaded historical bars

#### Scenario: Retry the current stream
- **WHEN** the user retries live updates and the new subscription reports `connected`
- **THEN** the warning clears, the new subscription becomes active and loaded history is unchanged

#### Scenario: Retry fails or old status arrives
- **WHEN** the new subscription throws/reports `disconnected`, or the old subscription later reports a status
- **THEN** the warning remains for the current stream and stale status does not replace current state

### Requirement: 行情更新与视图联动

行情源模式 SHALL 复用既有周期、范围标签、样式与价格轴行为。切换源或品种恢复默认视野和自动定标。历史前插和实时更新属于同一数据集，保留有效手动范围、样式和缩放，自动轴按新可见数据适配。追加时位于最新端的窗口跟随，浏览历史时保留时间位置。仅变更显示属性 SHALL 不重取历史或重订阅。

#### Scenario: 周期和范围

- **WHEN** 受控周期仍为 `1h` 时选择 `5m`
- **THEN** 仅通知回调，属性更新后才切换，按原可见时段请求历史，覆盖不足时使用默认视野

#### Scenario: 自管范围

- **WHEN** 非受控模式选择 `1d` 且历史足够
- **THEN** 显示末尾一天的一分钟数据并高亮该项，实时更新不会清除高亮

#### Scenario: 样式和轴

- **WHEN** 平均 K 线下手动定标后到达新快照
- **THEN** 以汇总序列重算平均 K 线，图例、价格轴和光标共用显示值，成交量使用汇总量，手动范围仍有效时保持不变

### Requirement: 离线合成行情源

包根 SHALL 导出 `createSyntheticDatafeed()`，返回实现全部六方法的独立行情源。它 SHALL 搜索及解析 DEMO、ACME 和 ALT；三个品种 SHALL 具有确定、互不相同的离线价格序列，且 DEMO 保持既有序列不变。历史 SHALL 有限、可分页且重叠窗口内的已结束分钟一致；实时快照 SHALL 按时钟更新当前分钟并跨分钟追加，全程不得访问网络。最后一个订阅取消后 SHALL 停止推送并释放计时器。

#### Scenario: 离线接入

- **WHEN** 显式传入工厂实例，使用可控时钟从同分钟推进至下一分钟，再卸载图表
- **THEN** 一分钟图先更新末根再增加一根，卸载后无计时器或网络请求

#### Scenario: 离线 Compare 品种可搜索与解析
- **WHEN** 使用 `createSyntheticDatafeed()` 搜索 ACME 或 ALT 并解析任一结果
- **THEN** 返回对应的 Synthetic 品种元数据和离线行情，不请求网络

#### Scenario: DEMO 序列保持兼容
- **WHEN** 使用 `createSyntheticDatafeed()` 读取 DEMO 的历史或实时快照
- **THEN** DEMO 保持原有确定性序列和分页行为

#### Scenario: 多品种订阅隔离
- **WHEN** 同一 synthetic Datafeed 同时订阅 DEMO 与 ACME，随后只取消 ACME
- **THEN** ACME 订阅停止且 DEMO 继续更新；取消 DEMO 后共享计时器停止

### Requirement: 模态对话框
图表对话框 SHALL 有唯一的 `dialog` 可访问名称，打开时焦点进入对话框，Tab 焦点保持在对话框内，Escape 或关闭按钮关闭并将焦点返回触发按钮。同一实例至多打开一个对话框；切换到其他图表菜单或对话框时关闭当前对话框。

#### Scenario: 焦点与关闭
- **WHEN** 对话框打开后按 Escape
- **THEN** 对话框关闭且焦点回到打开它的按钮

#### Scenario: 对话框互斥
- **WHEN** 对话框打开后从其他图表入口打开另一个面板
- **THEN** 仅保留最后打开的面板

### Requirement: 品种搜索与数据切换
品种搜索 SHALL 提供有名称的搜索框并调用当前 `datafeed.searchSymbols(query)`，显示匹配的品种、描述和交易所；选择结果后使用其 symbol 解析品种并切换行情。输入变化、失败或过期响应 SHALL 不得让旧结果覆盖当前查询。未提供行情源时对话框说明搜索不可用，不发起网络请求。显式 `symbol` 属性变化 SHALL 同步当前选择。

#### Scenario: 搜索并选择品种
- **WHEN** 输入匹配词并选择一项结果
- **THEN** 关闭搜索对话框，图表切换到该 symbol 的数据和元数据，并恢复该数据集的默认视野

#### Scenario: 过期查询
- **WHEN** 较早搜索请求在较新请求之后返回
- **THEN** 较早响应不替换当前查询结果

#### Scenario: 没有行情源
- **WHEN** 无 `datafeed` 时打开搜索
- **THEN** 显示本地数据不支持搜索的说明，图表数据不变且不请求网络

### Requirement: Controlled and observable symbol selection
`TradingChart` SHALL accept optional `onSymbolChange(symbol)`. When both `symbol` and `onSymbolChange` are supplied, search selections, synchronized grid requests and layout restores SHALL call the callback and the displayed symbol SHALL remain controlled by `symbol` until the prop changes. Without that pair, selections SHALL update locally; when a callback is supplied alone, it SHALL report the selected symbol. External `symbol` prop changes SHALL override local selection without calling the callback.

#### Scenario: Controlled symbol search
- **WHEN** a chart has `symbol="DEMO"` and `onSymbolChange`, and the user selects ALT
- **THEN** `onSymbolChange("ALT")` is called while the chart continues displaying DEMO until the prop updates

#### Scenario: Uncontrolled symbol selection with notification
- **WHEN** a chart has no controlled `symbol` and the user selects ALT with `onSymbolChange` supplied
- **THEN** the chart switches locally to ALT and reports ALT through the callback

#### Scenario: External symbol prop overrides local selection
- **WHEN** the parent changes the `symbol` prop after a local or linked selection
- **THEN** the chart displays the new prop symbol and does not call `onSymbolChange` for that prop update

#### Scenario: Controlled grid receiver
- **WHEN** a controlled chart receives a symbol through `syncSymbol`
- **THEN** it calls `onSymbolChange` and waits for the parent prop update before changing its displayed symbol

#### Scenario: Controlled layout restore
- **WHEN** a saved chart layout requests a different symbol from a controlled chart
- **THEN** it calls `onSymbolChange`, fails without partially applying the layout, and can be retried after the parent updates `symbol`

### Requirement: Optional chart-grid symbol synchronization
`TradingChartGrid` SHALL accept `syncSymbol`, defaulting to `false`. When enabled, selecting a search result in a visible datafeed-backed panel SHALL request that symbol in other visible datafeed-backed panels. Each receiver SHALL resolve the symbol through its own datafeed and retain its own interval, style, indicators and price-scale preferences. Panels without a datafeed or with static `data` SHALL remain unchanged.

#### Scenario: Synchronize a selected symbol
- **WHEN** select a symbol search result in a visible datafeed-backed chart with `syncSymbol` enabled
- **THEN** other visible datafeed-backed panels request the same symbol using their own feeds

#### Scenario: Preserve panel-specific chart settings
- **WHEN** a receiver changes symbol due to synchronization
- **THEN** its interval, style, indicators and price-scale preferences remain unchanged

#### Scenario: Keep static-data and built-in panels unchanged
- **WHEN** a sibling has static `data` or no datafeed
- **THEN** symbol synchronization does not change its symbol or displayed data

#### Scenario: Exclude hidden panels and prevent rebroadcast
- **WHEN** a panel is hidden by the current grid or applies a received symbol
- **THEN** hidden panels are not updated and a receiving panel does not rebroadcast the symbol

#### Scenario: Keep synchronization disabled by default
- **WHEN** `syncSymbol` is omitted or `false`
- **THEN** selecting a symbol in one panel does not change another panel

### Requirement: Compare 符号选择
Compare SHALL 使用当前 Datafeed 的符号搜索结果添加一个或多个唯一比较品种，并保持主品种不变。静态 `data` 模式或没有 Datafeed 时 Compare SHALL 不可用。未知或无法解析的比较品种不得使主图失效。

#### Scenario: 搜索并添加比较品种
- **WHEN** 用户在 Compare 搜索中选择有效品种
- **THEN** 该品种作为比较序列加入图表，主品种和主图数据保持不变

#### Scenario: 不添加重复品种
- **WHEN** 用户选择已在比较列表中的品种
- **THEN** 图表不增加第二条相同比较序列

#### Scenario: Datafeed 不可用
- **WHEN** 传入静态 `data` 或没有连接 Datafeed
- **THEN** Compare 控件显示不可用提示，不打开搜索且不发起网络请求

#### Scenario: 比较品种解析失败
- **WHEN** Datafeed 无法解析或读取比较品种
- **THEN** 主图保持可用，该比较项显示无数据状态并可被移除

### Requirement: 比较序列绘制与百分比定标
每个有效比较品种 SHALL 以独立颜色的折线叠加在主图时间轴上。比较值 SHALL 相对于该品种在当前可见范围内的首个有效收盘价归一化；添加首个比较品种时价格轴 SHALL 自动切换为百分比模式，移除比较品种后轴模式保持当前值。

#### Scenario: 比较走势归一化
- **WHEN** 比较品种在可见区间首个有效收盘为 100，后续收盘为 110
- **THEN** 百分比轴上的比较折线对应 +10%，且主图蜡烛仍使用主品种数据

#### Scenario: 多个比较品种
- **WHEN** 添加两个不同的比较品种
- **THEN** 两条折线共享主图时间轴且使用可区分的颜色，不创建独立窗格或价格轴

#### Scenario: 缺失时间点
- **WHEN** 比较品种在某个主图时间点没有行情
- **THEN** 该处显示折线缺口，不合成比较行情

#### Scenario: 切换价格轴模式
- **WHEN** 添加比较品种后用户选择其他可用价格轴模式
- **THEN** 主序列与比较折线继续使用当前轴模式绘制

### Requirement: 比较图例管理
图例 SHALL 为每个比较品种显示颜色标识、品种名称或代码及当前比较涨跌幅，并提供带无障碍名称的移除操作。比较数值 SHALL 跟随十字光标所指时间；指针离开主图后显示最新有效值。

#### Scenario: 比较值跟随十字光标
- **WHEN** 十字光标移到有主品种和比较品种行情的时间点
- **THEN** 比较图例显示该时间点相对可见区间基准的百分比变化

#### Scenario: 移除一条比较序列
- **WHEN** 用户移除一个比较品种
- **THEN** 只移除该品种的折线和图例项，主序列及其他比较品种保持不变

### Requirement: 比较 stream 断流反馈与重试
当某个 comparison Datafeed stream 断开时，比较图例 SHALL 按品种显示可访问的断流提示和 Retry 操作，同时保留已加载折线与最后涨跌幅。重试 SHALL 只替换该品种的 stream，使用新的 subscriber id，不重新请求历史，也不影响其他 comparison。被替换 stream 迟到的 status 和 bar events SHALL 被忽略。

#### Scenario: 比较流断开时保留最后值
- **WHEN** 一个 comparison stream 报告 `disconnected`
- **THEN** 仅该品种图例显示断流提示和 Retry 操作，其折线及最后涨跌幅仍可见

#### Scenario: 单独重试一个比较流
- **WHEN** 用户重试该 comparison，新的 stream 报告 `connected`
- **THEN** 仅该品种提示清除，历史保持不变，其他 comparison 不受影响

#### Scenario: 重试失败或旧回调迟到
- **WHEN** 新 stream 再次断开，或旧 stream 迟到地报告 bar/status
- **THEN** 当前品种仍显示断开状态，旧事件不得改变任何当前 comparison 数据

### Requirement: 比较品种连接错误反馈与重试
当比较品种准备连接或解析失败时，比较图例 SHALL 显示可访问的连接错误提示和 Retry 操作。Retry SHALL 只重新准备并解析该品种；成功后清除该错误并继续加载历史，失败后保留提示和 Retry。主图和其他比较品种 SHALL 不受影响。

#### Scenario: 重试比较品种解析
- **WHEN** 某个比较品种解析失败后，用户选择 Retry 且解析成功
- **THEN** 仅该品种连接错误提示清除并开始加载历史，主图和其他比较项保持不变

#### Scenario: 比较品种连接重试仍失败
- **WHEN** Retry 后该比较品种仍无法准备或解析
- **THEN** 该行继续显示连接错误提示和 Retry 操作，其他比较项保持不变

### Requirement: 比较品种历史错误反馈与重试
当比较品种的历史请求失败或返回无效 page 时，比较图例 SHALL 显示可访问的 history error 提示和 Retry 操作，并保留已加载 bars 与当前比较值。Retry SHALL 只重试该品种失败的历史请求，不重新解析、不重新订阅且不影响其他品种。成功后 SHALL 清除该提示；再次失败时 SHALL 保留提示和 Retry。

#### Scenario: 重试比较品种历史请求
- **WHEN** 某个比较品种历史请求失败后，用户选择 Retry 且请求成功
- **THEN** 该品种新增有效历史、错误提示清除，已有数据和其他比较项保持不变

#### Scenario: 比较品种历史重试仍失败
- **WHEN** Retry 后该品种历史请求再次失败或返回无效 page
- **THEN** 该行继续显示 history error 和 Retry，已加载数据与其他比较项保持不变

### Requirement: 比较品种生命周期与布局
比较品种 SHALL 随周期、session、行情源和主品种变化重新获取当前行情，并在移除、行情源切换或组件卸载时停止旧请求和订阅。主品种切换 SHALL 保留已配置的比较品种。保存布局 SHALL 保存比较品种代码；加载布局时 SHALL 使用当前 Datafeed 重新解析这些代码。缺少该字段的旧布局 SHALL 按空比较列表加载。

#### Scenario: 比较品种随周期更新
- **WHEN** 主图切换周期或 Regular/Extended 模式
- **THEN** 每个比较序列使用同一周期和 session 数据重新对齐，主图时间窗口保持不变

#### Scenario: 移除比较品种释放订阅
- **WHEN** 移除已开始订阅的比较品种
- **THEN** 该订阅只取消一次，不影响主品种和其他比较品种订阅

#### Scenario: 比较品种随布局恢复
- **WHEN** 保存后加载一个含比较品种的布局
- **THEN** 比较品种代码恢复并由当前 Datafeed 重新加载行情；布局不包含历史 K 线或 Datafeed 对象

#### Scenario: 读取旧布局
- **WHEN** 加载没有比较品种字段的旧布局
- **THEN** 图表正常加载且不添加比较序列

### Requirement: Measure 测量尺
Measure SHALL 在价格绘图区响应鼠标或触摸拖动，以起点和终点的 UTC 时间、原始价格显示一个半透明测量范围及连接线。测量标签 SHALL 显示有符号价格差、起点价格为正时的百分比变化、经过的主图 K 线间隔数和时间跨度；存在 `priceScale` 与 `minMove` 元数据时 SHALL 同时显示 tick 数。拖动释放后，测量 SHALL 保持在相同数据坐标上，直到下一次测量、选择其他工具或取消。单个图表至多显示一项测量；新测量替换旧项。

#### Scenario: 绘制测量并计算读数
- **WHEN** 用户从价格 100 的 K 线拖到价格 110 的第四根后释放
- **THEN** 图表显示测量范围及 +10.00、+10.00%、三根间隔和对应时间跨度；有品种最小价格变动元数据时同时显示 tick 数

#### Scenario: 测量固定于数据坐标
- **WHEN** 测量释放后平移、缩放图表或调整容器尺寸
- **THEN** 测量端点仍锚定原来的行情时间与价格

#### Scenario: 替换或取消测量
- **WHEN** 用户开始另一项测量、选择其他工具或按 Escape
- **THEN** 新测量替换旧项；选择其他工具或 Escape 清除测量，Escape 并恢复光标工具

#### Scenario: 测量不进入历史和布局
- **WHEN** 撤销、重做或保存布局
- **THEN** 临时测量不创建绘图历史项，也不写入布局

#### Scenario: 触摸测量与双指缩放
- **WHEN** 单指在 Measure 模式拖动后再开始双指手势
- **THEN** 单指可创建测量，双指手势取消尚未释放的测量并正常执行图表缩放

### Requirement: 图表设置
设置对话框 SHALL 有 `Symbol`、`Status line`、`Scales`、`Appearance` 四个标签页，支持方向键切换并正确标识当前页。Symbol 页 SHALL 显示当前品种元数据；Status line 页 SHALL 独立控制图例中的价格、成交量字段显隐，以及主图价格窗格的成交量 bars 显隐；主图成交量 bars 默认显示。Scales 页 SHALL 反映并修改现有价格轴模式、自动、倒置和轴侧状态；Appearance 页 SHALL 选择 light 或 dark 主题并可分别控制横向价格网格线与纵向时间网格线显隐，两种网格线默认显示。关闭后本图表内这些设置 SHALL 保留。

#### Scenario: 切换标签与更改状态行
- **WHEN** 在 Status line 关闭图例成交量，再切到另一个标签
- **THEN** 图例隐藏成交量行且设置保留

#### Scenario: 设置与工具栏同步
- **WHEN** 在 Scales 页选择倒置或在 Appearance 页选 dark
- **THEN** 价格轴菜单或底栏状态同步，图表按 dark 主题重绘且视野不变

#### Scenario: 独立隐藏主图成交量
- **WHEN** 在 Status line 关闭主图价格窗格的成交量 bars
- **THEN** 主图不再绘制 volume histogram，但图例成交量设置和独立 Volume indicator pane 不变

#### Scenario: 恢复主图成交量
- **WHEN** 在 Status line 重新打开主图成交量 bars
- **THEN** 主图恢复半透明成交量柱且不改变图表数据或视野

#### Scenario: 独立控制两种网格方向
- **WHEN** 在 Appearance 分别关闭横向价格网格线或纵向时间网格线
- **THEN** 只有对应方向的网格线消失，其他方向、价格轴、数据和视野保持不变

#### Scenario: 恢复网格方向
- **WHEN** 在 Appearance 重新打开任一网格方向
- **THEN** 该方向网格线恢复显示且另一方向设置不变

### Requirement: Persist price-pane volume visibility in chart layouts
The main price-pane volume overlay visibility SHALL be included in saved chart layouts. Layouts that omit the visibility field SHALL load with the overlay enabled for backward compatibility.

#### Scenario: Save and restore hidden price-pane volume
- **WHEN** the user hides main price-pane volume bars and saves a layout, then loads that layout
- **THEN** the main price-pane volume bars remain hidden and the legend Volume preference is restored independently

#### Scenario: Load a layout without the visibility field
- **WHEN** the user loads a chart layout saved before price-pane volume visibility was supported
- **THEN** main price-pane volume bars are shown by default

### Requirement: Persist grid-line visibility in chart layouts
Horizontal price-grid and vertical time-grid visibility SHALL be stored independently in chart layouts. Layouts that omit either grid visibility field SHALL load that direction as visible.

#### Scenario: Save and restore one hidden grid direction
- **WHEN** one grid direction is hidden and the user saves and loads a chart layout
- **THEN** that direction remains hidden and the other direction retains its separate setting

#### Scenario: Load a layout without grid visibility fields
- **WHEN** the user loads a chart layout saved before grid visibility was supported
- **THEN** horizontal and vertical grid lines are both shown

### Requirement: 指标选择器与对象树空状态
指标选择器 SHALL 列出本次注册且计算有效的指标定义，支持搜索，选择后创建指标实例；无搜索匹配时显示空结果且不改变图表。对象树 SHALL 按创建顺序列出当前实例全部绘图对象，显示对象类型与锁定/隐藏状态，并支持选择、锁定/解锁、隐藏/显示和删除。对象树列表、主图对象和左栏批量控制 SHALL 同步状态；对象为空时显示空状态。

#### Scenario: 指标尚未接入
- **WHEN** 在指标选择器查询一个无匹配的指标
- **THEN** 显示无可用指标结果，图表和图例不变

#### Scenario: 无绘图对象
- **WHEN** 打开空图表的对象树
- **THEN** 显示无绘图对象提示，且不创建绘图对象

#### Scenario: 对象操作同步
- **WHEN** 在对象树隐藏一个矩形，再选择其行并删除
- **THEN** 矩形先隐藏，删除后对象树与主图均不再有该对象

### Requirement: 指标选择器视觉一致性
指标选择器 SHALL 使用图表主题变量和通用 Dialog 控件样式呈现搜索区与空状态；指标结果 SHALL 以全宽主题化行展示名称及叠加/副图分类，并提供清晰的悬停与键盘焦点状态。窄屏下结果区 SHALL 在弹窗内纵向滚动且不造成横向溢出。

#### Scenario: 明暗主题一致
- **WHEN** 在 light 或 dark 图表主题下打开指标选择器
- **THEN** 弹窗、搜索框、空状态与指标行使用对应主题配色，结果行不显示浏览器默认按钮外观

#### Scenario: 指标行键盘焦点
- **WHEN** 键盘焦点移到一个指标结果行
- **THEN** 该行显示与其他图表弹窗控件一致的可见焦点状态，指标名称和分类仍清晰可读

#### Scenario: 窄屏结果滚动
- **WHEN** 在 390 CSS 像素视口打开含有多项结果的指标选择器
- **THEN** 结果可在弹窗内纵向滚动，搜索输入可见且页面没有横向溢出

### Requirement: 跳转日期
日期跳转对话框 SHALL 接收本地图表时间格式可表达的 UTC 日期和时间。确认后在当前周期与品种历史中定位至不晚于目标时间的最近 K 线，并将其置于绘图区中央附近；目标超出已加载行情范围时，先请求相应历史。跳转 SHALL 保留价格轴设置，取消日期输入不改变图表。

#### Scenario: 跳转到可见历史之外
- **WHEN** 在 feed 模式提交比当前最早记录更早的有效日期
- **THEN** 请求历史并在目标 K 线载入后将其显示在窗口中

#### Scenario: 取消跳转
- **WHEN** 关闭对话框而未确认
- **THEN** 视野和范围标签保持不变

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig`、`IndicatorCalculationContext` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。指标定义的 `calculate` SHALL 接受可选计算上下文，可提供交易所时区、session 描述、session mode 和 chart interval duration。省略定义时注册四十三种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、Volume Weighted Moving Average、VWAP、Pivot Points Standard、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Ultimate Oscillator、MACD、Percentage Price Oscillator、TRIX、Awesome Oscillator、Chaikin Oscillator、Chaikin Volatility、Chaikin Money Flow、Bollinger Bands、Bollinger %B、Bollinger Bandwidth、Donchian Channels、Ichimoku Cloud、Volume Profile, Visible Range、Volume、Stochastic Oscillator、Stochastic RSI、Williams %R、Aroon Indicator、Average True Range、Average Directional Index、Vortex Indicator、Supertrend、Keltner Channels、Commodity Channel Index、Rate of Change、Elder's Force Index、Money Flow Index、On-Balance Volume、Price Volume Trend、Accumulation/Distribution Line 和 Parabolic SAR 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

### Requirement: 指标模板管理
Indicator templates SHALL 打开可访问的模板管理对话框，支持保存当前非空指标列表、重命名和删除模板。名称 SHALL 非空且在同一存储中唯一；保存或重命名为已占用名称时显示错误且保留原模板。无活动指标时保存入口不可用。存储读取或写入失败 SHALL 显示错误状态并保持当前图表不变。

#### Scenario: 保存和重命名模板
- **WHEN** 用户为当前指标列表输入唯一名称并保存，随后将模板重命名为另一可用名称
- **THEN** 模板列表显示保存与重命名后的名称，模板内容仍对应原指标设置

#### Scenario: 删除模板
- **WHEN** 用户删除一个已保存模板
- **THEN** 该模板从列表和存储移除，图表当前指标保持不变

#### Scenario: 存储错误
- **WHEN** 模板存储读取或写入失败
- **THEN** 对话框显示可访问错误提示，现有指标和图表保持可用

### Requirement: 应用指标模板
模板 SHALL 只保存指标定义 id 与输入值，不保存实例 id、行情或计算结果。应用模板时 SHALL 对当前已注册定义重新校验输入并为每个可用配置生成新的唯一实例 id；未知定义 SHALL 被跳过并说明，若没有任何可用配置则 SHALL 保持当前指标列表不变。受控 `indicators` 模式 SHALL 只通过 `onIndicatorsChange` 请求应用结果，未受控模式 SHALL 更新本地指标。

#### Scenario: 应用模板生成新实例
- **WHEN** 用户应用一个包含 SMA 与 RSI 的模板
- **THEN** 两个指标以模板参数重新加入，使用新的唯一实例 id，并按实例规则重算

#### Scenario: 缺少当前定义
- **WHEN** 模板包含当前未注册的指标定义
- **THEN** 该配置不应用并向用户说明；若模板没有剩余可用配置，当前指标列表不变

#### Scenario: 受控图表应用模板
- **WHEN** 在受控指标数组图表中应用模板
- **THEN** 调用 `onIndicatorsChange` 请求模板配置，父属性更新前当前图表指标不变

#### Scenario: 布局与模板分离
- **WHEN** 保存或加载图表布局
- **THEN** 布局只保存当前活动指标配置，不包含模板库记录

### Requirement: 指标实例管理
指标选择 SHALL 为指标添加一个带唯一实例 id 的配置，每个配置可独立设置输入参数并移除。指标数组受 `indicators` 控制时 SHALL 仅通过 `onIndicatorsChange` 请求变更；未受控时 SHALL 使用 `defaultIndicators` 初始化并内部维护。

#### Scenario: 添加和移除实例
- **WHEN** 依次添加两个相同 SMA，再移除其中一个实例
- **THEN** 另一实例与其计算结果保留

#### Scenario: 受控指标数组
- **WHEN** 使用受控数组添加 RSI
- **THEN** 回调收到包含 RSI 的下一数组，而父属性更新前现有实例不变

#### Scenario: 修改指标参数
- **WHEN** 在指标设置中把 SMA 周期从 9 改为 20
- **THEN** 只更新所选实例并重新计算它的结果

### Requirement: 内置指标计算
内置 SMA/EMA 默认长度为 9，RSI 为 14，MACD 为 12/26/9，Chaikin Oscillator 为 3/10，Elder's Force Index 默认 EMA length 为 13，Bollinger Bands 为 20/2，Volume 无输入参数；Aroon Indicator 默认 period 为 25；Stochastic Oscillator 的 lookback、%K smoothing 与 %D smoothing 默认分别为 14、3、3；Average True Range 默认周期为 14；Commodity Channel Index 默认 period 为 20；Rate of Change 默认 period 为 12；Money Flow Index 默认 period 为 14；On-Balance Volume 与 Price Volume Trend 无输入参数；Accumulation/Distribution Line 无输入参数；Parabolic SAR 默认 acceleration step 与 maximum 分别为 0.02 和 0.2；Keltner Channels 默认 EMA length、ATR length 和 multiplier 分别为 20、10、2；Supertrend 默认 ATR length 与 multiplier 分别为 10、3。SMA 使用收盘简单平均；EMA 以首个完整周期 SMA 为种子并使用 `2/(n+1)`；RSI 与 ATR 使用 Wilder 平滑；MACD 使用快慢 EMA 差及信号 EMA；布林带使用周期均值和总体标准差；Volume 输出原始成交量并按源 K 线涨跌分列；Stochastic Oscillator 以滚动最高/最低和收盘计算 raw %K，再顺序平滑得到 %K 与 %D；Aroon Up/Down 按 lookback bars 内距离最近 high/low 极值的 bars-since 计算，并在平手时采用最近 bar；ATR 使用高低区间和相对前收盘的绝对差计算 True Range；CCI 使用 Typical Price 与周期均值偏差按 0.015 归一化；ROC 计算当前收盘价相对 period 根之前收盘价的百分比变化；MFI 以 Typical Price 乘成交量形成原始资金流，根据相邻 Typical Price 的方向分类并比较周期正负资金流和；OBV 在收盘上涨时加成交量、下跌时减成交量、平收时保持累积值；PVT 首个有效值为零，后续按 `previousPVT + volume × (close - previousClose) / previousClose` 累计；Parabolic SAR 使用 acceleration factor 追踪趋势极值，按前两根同向极值约束 SAR 并在价格穿越时反转；Keltner 中心线为 EMA(close)，上下轨为中心线分别加/减 multiplier 倍 Wilder ATR；Supertrend 以 `(high+low)/2 ± multiplier × ATR` 形成 basic bands，依照前一 final band 与 close 更新 trailing bands，并在 close 穿越相反 band 时反转趋势；Chaikin Oscillator 为 ADL 的 fast EMA 减 slow EMA，使用完整周期 SMA 作为各自 seed；Elder's Force Index 为相邻 close 变化乘当前 volume 后进行 EMA 平滑。预热不足或必要 OHLC 无效时 SHALL 返回空值；平坦 Stochastic 区间的 raw %K SHALL 为 50，CCI 窗口的平均偏差为零时 SHALL 输出 0，MFI 正负资金流和均为零时 SHALL 输出 50；OBV 在收盘价或成交量无效处 SHALL 返回空值，并在下一有效 bar 以当前累计量恢复。输出时间顺序与输入一一对应，不修改输入。

#### Scenario: 预热和数值稳定
- **WHEN** 以不足 26 根数据计算 MACD，且以恒定收盘价计算 RSI
- **THEN** 未预热的值为空，RSI 在变动为零时为 50，所有有限结果均不为无穷值

#### Scenario: 直播修订
- **WHEN** 同一时间的最新 K 线被 feed 修订
- **THEN** 受影响的指标数值随当前 OHLCV 重算，不新增重复时间点

#### Scenario: Volume direction and source values
- **WHEN** 计算上涨、下跌或平收的 K 线 Volume
- **THEN** 完整成交量只出现在相应方向的 histogram 列；平收归为上涨色，原始成交量数值不被归一化

#### Scenario: Stochastic warm-up and flat range
- **WHEN** 计算窗口不足、包含无效 OHLC，或窗口最高价等于最低价
- **THEN** 前两种情况的输出为空；平坦区间的 raw %K 为 50，后续平滑按各自周期正常预热

#### Scenario: Stochastic bounded values
- **WHEN** 计算有效 Stochastic Oscillator 窗口
- **THEN** %K 与 %D 均在 0 到 100 之间，并使用最近的有效 bars 计算

#### Scenario: ATR True Range and warm-up
- **WHEN** 计算 ATR 窗口内的有效 OHLC 数据
- **THEN** True Range 为 `max(high-low, abs(high-previousClose), abs(low-previousClose))`；第一根 bar 使用 `high-low`，首个 ATR 是 period 个有效 TR 的算术平均，后续使用 Wilder recurrence；预热期间输出为空

#### Scenario: ATR invalid data and recovery
- **WHEN** True Range 窗口中出现无效 OHLC，随后又有连续有效数据
- **THEN** 无效区间输出为空并重置预热；达到完整 period 后重新输出有限、非负 ATR

#### Scenario: CCI formula and warm-up
- **WHEN** 计算连续 period 根有效 OHLC bars
- **THEN** 每根 bar 的 Typical Price 为 `(high+low+close)/3`；CCI 为 `(Typical Price - period SMA) / (0.015 * meanDeviation)`，其中 meanDeviation 是该窗口 Typical Price 相对其 SMA 的平均绝对偏差；首个有效值在完整窗口结束时输出

#### Scenario: CCI flat or invalid window
- **WHEN** CCI 窗口的 meanDeviation 为零，或窗口中包含无效 OHLC
- **THEN** 零偏差时输出 0；无效窗口及其后未重新预热的窗口输出空值，连续有效 bars 达到完整周期后恢复

#### Scenario: ROC formula and warm-up
- **WHEN** 计算 period 根之前与当前收盘价均为有限非零基数的 bar
- **THEN** 输出 `100 * (currentClose - previousClose) / previousClose`，前 period 根输出为空

#### Scenario: ROC invalid and zero reference close
- **WHEN** 当前收盘价或 period 根之前的收盘价无效，或 reference close 为 0
- **THEN** 当前 ROC 输出为空，其它有效 bar 仍独立计算

#### Scenario: MFI classification and warm-up
- **WHEN** 计算连续 period 个有效资金流变化
- **THEN** Typical Price 上升时资金流计为正、下降时计为负、相同时不计入任一方向；完整 period 后使用正负资金流和计算 0–100 的 MFI

#### Scenario: MFI invalid data and neutral flow
- **WHEN** OHLC 或成交量无效，或窗口中正负资金流和均为零
- **THEN** 无效 bar 输出为空并重置预热；两类资金流均为零时输出 50，连续有效流恢复后重新计算

#### Scenario: OBV direction and initial value
- **WHEN** 计算连续有效收盘价与成交量
- **THEN** 首个有效 OBV 为 0；收盘上涨时增加当前成交量，收盘下跌时减少当前成交量，平收时保持累积值

#### Scenario: OBV invalid data and recovery
- **WHEN** 收盘价或成交量无效，随后又有有效 bar
- **THEN** 无效 bar 的输出为空且不改变当前累积值；下一根有效 bar 显示未改变的累积值并重新建立比较收盘价

#### Scenario: PVT initial value and formula
- **WHEN** 输入连续有效收盘价和非负成交量
- **THEN** 首个有效 PVT 为零；后续按 `previousPVT + volume × (close - previousClose) / previousClose` 累计

#### Scenario: PVT invalid data and zero reference close
- **WHEN** 收盘价或成交量无效、成交量为负，或 previous close 为零
- **THEN** 对应 bar 输出空值并保留累计值；无效数据后下一有效 bar 重新建立参考 close，零参考 close 后当前 close 成为后续参考

#### Scenario: PVT overflow reset
- **WHEN** percentage change、成交量贡献或累计值变成非有限数
- **THEN** 当前 bar 输出空值、累计值重置为零，后续有效 bar 从零开始

#### Scenario: Parabolic SAR initialization and reversal
- **WHEN** 有两个连续有效的 OHLC bars 后价格继续沿当前趋势发展，或穿越当前 SAR
- **THEN** 初始趋势由前两根 close 决定，uptrend 初始 SAR 为首根 low、downtrend 初始 SAR 为首根 high；后续 SAR 朝趋势极值按 AF 加速并受前两根相反极值约束，价格穿越 SAR 时以先前极值反转并将 AF 重置为 step

#### Scenario: Parabolic SAR invalid data and settings
- **WHEN** 参数 step/max 或 high/low/close 无效，或中途出现无效 OHLC
- **THEN** 参数保持在允许范围且 max 不低于 step；无效 bar 输出为空并重置趋势，两个连续有效 bars 后重新初始化

#### Scenario: Keltner Channels calculation and warm-up
- **WHEN** EMA(close) 与 Wilder ATR 在同一 bar 都有有效值
- **THEN** center 为 EMA(close)，upper 为 center + multiplier × ATR，lower 为 center - multiplier × ATR；任一输入未预热或无效时三条线均为空

#### Scenario: Keltner Channels input ranges
- **WHEN** 配置 EMA length、ATR length 或 multiplier
- **THEN** 两个 length 保持为有效正整数，multiplier 为有限正值，三条输出保持时间对齐

#### Scenario: Chaikin Oscillator formula and warm-up
- **WHEN** ADL 的 fast 与 slow EMA 都预热有效
- **THEN** 输出 `EMA(ADL, fast) - EMA(ADL, slow)`；预热不足时输出空值

#### Scenario: Chaikin Oscillator invalid data and recovery
- **WHEN** ADL 输入有无效 bar，随后恢复有效
- **THEN** 两个 EMA 都重置并各自重新预热；只在两者同时有有效值时输出差值，结果为有限值

#### Scenario: Elder Force Index formula and warm-up
- **WHEN** 输入包含完整有效的价格变化和成交量序列
- **THEN** raw force 为收盘变化乘当前成交量，完成 period 个 raw force 的 SMA seed 后开始输出 EMA

#### Scenario: Elder Force Index invalid input and recovery
- **WHEN** 当前/前一收盘价无效，当前成交量无效或为负，随后输入恢复有效
- **THEN** 对应 raw force 为空并重置 EMA 预热；连续 period 个新有效 raw force 后恢复有限输出

#### Scenario: Supertrend bands and initialization
- **WHEN** ATR 首次有效，且后续继续输入有效 bars
- **THEN** 初始方向在 close 大于等于 midpoint 时为 up，否则为 down；uptrend 输出 lower final band，downtrend 输出 upper final band

#### Scenario: Supertrend trailing and reversal
- **WHEN** 价格沿现有趋势移动，或 close 穿越 active band
- **THEN** active band 按前一 final band recurrence trailing；close 向上穿越上轨时反转为 uptrend，向下穿越下轨时反转为 downtrend

#### Scenario: Supertrend invalid data and recovery
- **WHEN** OHLC 无效或 ATR 不可用
- **THEN** 输出空值并重置趋势；ATR 再次预热有效后按当前 close 与 midpoint 重新初始化

### Requirement: Stochastic RSI calculation
Stochastic RSI SHALL 默认 RSI 长度 14、Stochastic 长度 14、%K 平滑 3、%D 平滑 3。先对收盘价计算 Wilder RSI，再将每个 RSI 值映射到最近 stochastic 窗口的 0–100 区间，随后依次平滑得到 %K 与 %D；RSI 窗口区间为零时 raw %K SHALL 为 50。

#### Scenario: Stochastic RSI 公式和预热
- **WHEN** RSI 窗口、stochastic 窗口及两段平滑均已具备完整有效值
- **THEN** %K 与 %D 按时间对齐输出且始终在 0 到 100 之间，预热不足的输出为空

#### Scenario: 平坦 RSI 窗口
- **WHEN** stochastic 窗口中的 RSI 值全部相同
- **THEN** raw %K 为 50，并在平滑窗口预热完成后使 %K 与 %D 为 50

#### Scenario: 无效收盘后的恢复
- **WHEN** 收盘价无效后恢复为有效序列
- **THEN** RSI、raw %K、%K 与 %D 依赖各自完整窗口重新预热后才输出

#### Scenario: Stochastic RSI 数值安全
- **WHEN** RSI 区间、归一化或平滑产生非有限中间值
- **THEN** 对应输出为空，其余时间点继续输出有限且对齐的值

### Requirement: TRIX calculation
TRIX SHALL default to EMA length 18 and signal length 9. It SHALL calculate the percentage change of the triple-smoothed close from the preceding triple-smoothed value; signal SHALL be an EMA of valid TRIX values.

#### Scenario: TRIX formula and warm-up
- **WHEN** three EMA stages are valid on consecutive bars and a previous triple-smoothed value is available
- **THEN** TRIX equals `100 × (current tripleEMA - previous tripleEMA) / previous tripleEMA`; signal is emitted after a complete signal EMA warm-up

#### Scenario: TRIX zero reference and invalid recovery
- **WHEN** the previous triple-smoothed value is zero or close input is invalid
- **THEN** TRIX is null for that change; invalid source gaps restart all EMA stages, and signal warm-up restarts after a TRIX gap

#### Scenario: TRIX numeric safety
- **WHEN** a triple EMA, percent change, signal or histogram intermediate is non-finite
- **THEN** affected output values are null and no NaN or infinite values are emitted

### Requirement: True Strength Index calculation
TSI SHALL default to long EMA 25, short EMA 13 and signal EMA 7. It SHALL calculate `100 × EMA(EMA(momentum, long), short) / EMA(EMA(abs(momentum), long), short)`, where momentum is the close change; signal SHALL be an EMA of valid TSI values.

#### Scenario: TSI formula and warm-up
- **WHEN** valid closes provide enough momentum observations for both smoothing stages
- **THEN** TSI aligns to input bars and remains between -100 and 100; the signal line begins after its complete EMA warm-up

#### Scenario: TSI flat momentum
- **WHEN** the smoothed absolute momentum is zero after warm-up
- **THEN** TSI outputs the neutral value 0

#### Scenario: TSI invalid data and recovery
- **WHEN** close data is non-finite
- **THEN** TSI and signal outputs are null while all EMA stages restart; after a valid close-to-close change run warms up, outputs resume

#### Scenario: TSI numeric safety
- **WHEN** smoothed momentum or its absolute denominator produces non-finite arithmetic
- **THEN** affected TSI/signal values are null and no NaN or infinite outputs are emitted

### Requirement: Ultimate Oscillator calculation
Ultimate Oscillator SHALL default to periods 7, 14 and 28 with weights 4, 2 and 1. For each valid bar, buying pressure SHALL equal `close - min(low, previousClose)` and true range SHALL equal `max(high, previousClose) - min(low, previousClose)`; the first bar of each valid run SHALL use close-low and high-low respectively. The output SHALL be `100 × (4 × average7 + 2 × average14 + average28) / 7`, where each average is the rolling sum of buying pressure divided by true range.

#### Scenario: Ultimate Oscillator formula and warm-up
- **WHEN** all three lookback windows contain complete valid buying-pressure and true-range values
- **THEN** the oscillator is emitted at the current bar, aligned to input timestamps, between 0 and 100; earlier bars are null

#### Scenario: Ultimate Oscillator flat window
- **WHEN** a rolling window has zero total true range
- **THEN** that window's average buying pressure is zero

#### Scenario: Ultimate Oscillator invalid OHLC recovery
- **WHEN** OHLC is non-finite, high is below low, or close is outside the bar range
- **THEN** affected windows are null; the next valid bar begins a new run using its own high-low and close-low values, and outputs resume after all periods warm up

#### Scenario: Ultimate Oscillator numeric safety
- **WHEN** buying pressure, true range, rolling sums or the final oscillator is non-finite
- **THEN** the affected output is null and no NaN or infinite values are emitted

### Requirement: Chande Momentum Oscillator calculation
CMO SHALL default to a 14-bar lookback of close changes and calculate `100 × (sum(gains) - sum(losses)) / (sum(gains) + sum(losses))`, where gains and losses are positive and negative close changes over the window.

#### Scenario: CMO formula and warm-up
- **WHEN** a complete valid period of close changes is available
- **THEN** CMO emits the signed momentum ratio at the current bar, remains between -100 and 100, and earlier bars are null

#### Scenario: CMO flat window and invalid recovery
- **WHEN** all changes in the valid window are zero or a required close is invalid
- **THEN** an all-flat window outputs zero; invalid windows are null and valid output resumes after a full period of new close changes

#### Scenario: CMO numeric safety
- **WHEN** a close change, rolling sum, denominator or final ratio is non-finite
- **THEN** the affected value is null and no NaN or infinite output is emitted

### Requirement: Choppiness Index calculation
CHOP SHALL default to a 14-bar period of valid OHLC bars and calculate `100 × log10(sum(trueRange) / (highestHigh - lowestLow)) / log10(period)`. True range SHALL compare each bar's high/low with the previous close; the first bar of a valid run SHALL use high-low. The period SHALL be at least 2.

#### Scenario: CHOP formula and warm-up
- **WHEN** a complete valid OHLC period is available
- **THEN** CHOP emits at the current bar, aligned to input timestamps, within 0–100; earlier bars are null

#### Scenario: CHOP zero range
- **WHEN** the highest high equals the lowest low in a complete window
- **THEN** CHOP is null because the range ratio is undefined

#### Scenario: CHOP invalid OHLC recovery
- **WHEN** OHLC is non-finite, high is below low, or close is outside the bar range
- **THEN** any window containing the invalid bar is null, prior close is reset, and outputs resume after a complete valid period beginning with the next valid bar

#### Scenario: CHOP numeric safety
- **WHEN** true range, accumulated range, range ratio or logarithm is non-finite or non-positive
- **THEN** the affected output is null and no NaN or infinite value is emitted

### Requirement: Bollinger %B calculation
Bollinger %B SHALL default to length 20 and deviation 2, using population standard deviation bands. It SHALL calculate `(close - lowerBand) / (upperBand - lowerBand)` over each complete valid close window and preserve values below 0 or above 1.

#### Scenario: %B formula and warm-up
- **WHEN** a complete valid close window is available
- **THEN** %B emits at the current bar, aligned to input timestamps; earlier bars are null

#### Scenario: %B flat band
- **WHEN** a complete close window has zero band width
- **THEN** %B emits the neutral value 0.5

#### Scenario: %B invalid or unsafe data
- **WHEN** a close window is incomplete or a band, ratio or intermediate is non-finite
- **THEN** %B is null for the affected window and resumes after a complete valid window

### Requirement: Bollinger Bandwidth calculation
Bollinger Bandwidth SHALL default to length 20 and deviation 2, using population standard deviation bands. It SHALL calculate `100 × (upperBand - lowerBand) / middleBand` on each complete valid close window.

#### Scenario: Bandwidth formula and warm-up
- **WHEN** a complete valid close window has a non-zero middle band
- **THEN** Bandwidth emits the percentage band width at the current bar; earlier bars are null

#### Scenario: Bandwidth flat band and zero middle
- **WHEN** a complete close window has zero deviation or a zero middle band
- **THEN** Bandwidth is zero for a zero-width band with a non-zero middle, and null for a zero middle

#### Scenario: Bandwidth invalid or unsafe data
- **WHEN** a close window is incomplete or band arithmetic is non-finite
- **THEN** Bandwidth is null for the affected window and resumes after a complete valid window

### Requirement: Kaufman's Adaptive Moving Average calculation
KAMA SHALL default to Efficiency Ratio Length 10, Fast Length 2 and Slow Length 30. It SHALL seed each valid close run with an SMA of Length closes, then use the efficiency ratio and squared interpolated fast/slow smoothing constant to adapt each following value.

#### Scenario: KAMA seed and adaptive formula
- **WHEN** a complete valid seed window and a subsequent efficiency window are available
- **THEN** KAMA first emits the seed SMA, then updates as `previousKAMA + smoothingConstant × (close - previousKAMA)`, where `smoothingConstant = (ER × (fastSC - slowSC) + slowSC)^2`, `fastSC = 2/(fast+1)`, `slowSC = 2/(slow+1)`, and `ER = abs(close - close[length bars ago]) / sum(abs(close changes))`

#### Scenario: KAMA flat volatility and invalid periods
- **WHEN** the efficiency window has zero total volatility or Fast Length is not less than Slow Length
- **THEN** zero volatility uses ER 0; invalid period ordering emits null until valid Fast/Slow inputs are provided

#### Scenario: KAMA invalid close recovery
- **WHEN** a close is non-finite
- **THEN** KAMA and its seed reset; output resumes after a complete new seed window and a valid following efficiency window

#### Scenario: KAMA numeric safety
- **WHEN** efficiency, volatility, smoothing constant or the next KAMA is non-finite
- **THEN** the affected output is null, state resets and no NaN or infinite value is emitted

### Requirement: Vortex Indicator calculation
Vortex Indicator SHALL default to period 14 and calculate +VI and −VI as the rolling sums of positive and negative vortex movement divided by the rolling sum of true range over the same period. Positive movement SHALL equal `abs(currentHigh - previousLow)` and negative movement SHALL equal `abs(currentLow - previousHigh)`; true range SHALL use high-low and gaps from the previous close.

#### Scenario: Vortex warm-up and formula
- **WHEN** a complete period of valid movement and true-range values is available after a valid prior bar
- **THEN** +VI and −VI emit together at the current bar, aligned to input timestamps; earlier bars are null

#### Scenario: Vortex invalid OHLC recovery
- **WHEN** high, low or close is non-finite, high is below low, or close is outside the bar range
- **THEN** outputs for windows containing the invalid bar are null and both movement references reset; output resumes after a new prior bar and a complete valid period

#### Scenario: Vortex zero range and numeric safety
- **WHEN** rolling true-range sum is zero or movement, sums or ratios are non-finite
- **THEN** affected +VI and −VI values are null and no NaN or infinite output is emitted

### Requirement: Awesome Oscillator calculation
Awesome Oscillator SHALL default to Fast Length 5 and Slow Length 34. It SHALL calculate the simple average of median price `(high + low) / 2` over each length and subtract the slow average from the fast average. Fast Length SHALL be less than Slow Length.

#### Scenario: AO formula and warm-up
- **WHEN** both average windows contain complete valid median-price data
- **THEN** AO emits `fastSMA - slowSMA` at the current bar, aligned to input timestamps; earlier bars are null

#### Scenario: AO invalid OHLC recovery
- **WHEN** high or low is non-finite, high is below low, or median-price arithmetic is non-finite
- **THEN** windows containing that bar are null and output resumes when both averages have complete valid windows

#### Scenario: AO period order and flat prices
- **WHEN** Fast Length is not less than Slow Length or median prices are constant over the slow window
- **THEN** invalid period order emits nulls; a valid flat window emits AO=0

### Requirement: Donchian Channels calculation
Donchian Channels SHALL default to a 20-bar lookback. The upper line SHALL equal the highest high in the current lookback, the lower line SHALL equal the lowest low, and the middle line SHALL equal their arithmetic midpoint.

#### Scenario: Donchian lines and warm-up
- **WHEN** a complete valid lookback window is available
- **THEN** upper, lower, and middle values are emitted at the current bar and align one-to-one with the input timestamps; earlier bars are null

#### Scenario: Donchian invalid-window recovery
- **WHEN** any required high or low in the lookback is non-finite or high is below low
- **THEN** all three lines are null for windows containing that bar and resume when a complete valid window is available

### Requirement: Configure Ichimoku Cloud periods
The built-in Ichimoku Cloud SHALL provide conversion, base, span B and displacement lengths. Their default values SHALL be 9, 26, 52 and 26 bars respectively.

#### Scenario: Default and editable lengths
- **WHEN** Ichimoku Cloud is added with defaults or its four inputs are changed
- **THEN** the chart uses lengths 9/26/52/26 by default and recalculates the five lines from the selected lengths

### Requirement: Calculate Ichimoku Cloud lines
Tenkan-sen and Kijun-sen SHALL equal the midpoint of the highest high and lowest low in their respective trailing windows. Senkou Span A SHALL equal the midpoint of Tenkan-sen and Kijun-sen; Senkou Span B SHALL equal the midpoint of the highest high and lowest low over the span B window. Chikou Span SHALL use the current close. Incomplete or invalid OHLC windows SHALL produce no value for the affected line.

#### Scenario: Midpoint line calculation
- **WHEN** a complete valid OHLC window is available
- **THEN** each Tenkan, Kijun and Span B value is the midpoint between that window's highest high and lowest low, and Span A is the midpoint of Tenkan and Kijun

#### Scenario: Warm-up and invalid data
- **WHEN** the required trailing window is incomplete or contains invalid OHLC
- **THEN** the affected line has no value until a complete valid window is available

### Requirement: Render Ichimoku Cloud with displaced lines
Ichimoku Cloud SHALL overlay the price plot with Tenkan-sen and Kijun-sen at their source bar positions, Senkou Spans A and B displaced forward by the configured number of bars, and Chikou Span displaced backward by that number of bars. The area between the Senkou spans SHALL be filled with a bullish color when Span A is at or above Span B and a bearish color otherwise. Rendering SHALL clip to the existing plot and SHALL NOT add bars, change the viewport or alter the shared price scale.

#### Scenario: Render the cloud and conversion/base lines
- **WHEN** Ichimoku Cloud has valid values in the visible range
- **THEN** Tenkan and Kijun align to their source bars and the cloud is filled between the forward-shifted Senkou lines according to their relative values

#### Scenario: Render the lagging close line
- **WHEN** a valid close has a chart position after applying the backward displacement
- **THEN** Chikou Span is drawn at that earlier bar position and omitted when the projected position is before loaded history

#### Scenario: Clip projections at the plot edges
- **WHEN** a displaced line or cloud extends beyond the current plot
- **THEN** only the portion inside the plot is drawn and the chart's loaded bars and viewport remain unchanged

### Requirement: Aroon calculation
Aroon Indicator SHALL default to a 25-bar lookback and output Aroon Up/Down as `100 × (period - barsSinceExtreme) / period` using the current bar plus the prior `period` bars. The most recent tied extreme SHALL be used.

#### Scenario: Aroon values and first complete window
- **WHEN** a complete valid `period + 1` window of highs and lows is available
- **THEN** Up and Down are aligned to the current input bar, remain within 0–100, and equal 100 when the current bar makes the respective extreme

#### Scenario: Aroon ties, warm-up and invalid data
- **WHEN** the window has no complete history or includes a non-finite high/low or high below low
- **THEN** both outputs are null; when a high/low ties within a valid window, bars-since-extreme is measured from the latest matching bar; later valid windows recover

### Requirement: ADX directional movement calculation
ADX SHALL default to period 14. The first bar of each valid run SHALL use high-low as true range and zero directional movement; subsequent bars SHALL select +DM or −DM only when its positive high/low movement strictly exceeds the opposite movement.

#### Scenario: ADX directional movement and ties
- **WHEN** successive valid bars have positive upward or downward high/low movement, including equal competing movements
- **THEN** the strictly larger positive movement is assigned to its matching DM series; ties and non-positive movements contribute zero

### Requirement: ADX Wilder calculation and recovery
ADX SHALL seed period-length smoothed true range/+DM/−DM from the first valid run, calculate +DI/−DI as 100 times smoothed DM divided by smoothed true range, and calculate DX as 100 times their absolute difference divided by their sum. ADX SHALL seed from period consecutive DX values and thereafter use Wilder smoothing. Zero denominators SHALL yield zero DI or DX values as applicable.

#### Scenario: ADX warm-up and bounds
- **WHEN** a valid run contains enough bars to seed directional values and then period DX values
- **THEN** +DI, −DI and ADX align to input bars, remain within 0–100, and are null before their respective warm-ups finish

#### Scenario: ADX invalid data and recovery
- **WHEN** required OHLC is non-finite, high is below low, or close is outside the bar range
- **THEN** all outputs become null and directional/ADX warm-ups restart from the next valid bar

#### Scenario: ADX numeric safety
- **WHEN** true-range, directional movement, smoothed values or ratios are non-finite
- **THEN** affected outputs are null and no emitted result is NaN or infinite

### Requirement: Hull Moving Average calculation
HMA SHALL default to length 9 and calculate `WMA(2 × WMA(close, round(length/2)) - WMA(close, length), round(sqrt(length)))`. WMA SHALL give weights 1 through length from oldest to newest bar.

#### Scenario: HMA formula and warm-up
- **WHEN** all weighted-average stages have complete valid close windows
- **THEN** HMA emits the formula result aligned to the current input bar; earlier values are null

#### Scenario: HMA invalid data and recovery
- **WHEN** any close required by an HMA stage is non-finite
- **THEN** affected outputs are null and resume after every stage has enough consecutive valid inputs to warm up again

#### Scenario: HMA finite output
- **WHEN** weighted-average arithmetic produces a non-finite intermediate or result
- **THEN** the affected output is null and other bars are independently evaluated

### Requirement: Volume Weighted Moving Average calculation
VWMA SHALL default to a 20-bar lookback and calculate `sum(close × volume) / sum(volume)` over the complete rolling window.

#### Scenario: VWMA calculation and warm-up
- **WHEN** a complete valid window with positive total volume is available
- **THEN** VWMA emits the volume-weighted average close at the current bar; earlier bars are null

#### Scenario: VWMA invalid data and zero volume
- **WHEN** a window contains a non-finite close/volume, negative volume, or has a total volume of zero
- **THEN** the output is null for that window and resumes when a complete valid window with positive volume is available

#### Scenario: VWMA overflow
- **WHEN** a weighted product, sum or final VWMA is non-finite
- **THEN** that window's output is null and other windows are independently evaluated

### Requirement: Session VWAP calculation
VWAP SHALL 将典型价格 `(high + low + close) / 3` 按成交量累计加权。Regular mode 使用 `session`，Extended mode 使用可选 `extendedSession`。若对应 schedule 有效且提供 interval duration，VWAP SHALL 在首个包含该 session 开盘时刻的 chart bar 重置；若对应 schedule 缺失、无效或为 `24x7`，则 SHALL 按交易所本地日期重置。指标 SHALL 使用上下文时区；未提供或无效时使用 UTC。

#### Scenario: VWAP 公式和日界重置
- **WHEN** 同一交易所本地日期中出现有效正成交量 bar，随后进入新本地日期，且当前模式没有有效分段 session
- **THEN** VWAP 输出累计 `sum(typical price × volume) / sum(volume)`，并在新日期重新累计

#### Scenario: VWAP regular session 开盘重置
- **WHEN** session 为 `0930-1600:23456` 且一个 1h chart bar 从当地 09:00 开始并覆盖 09:30 开盘
- **THEN** VWAP 在该 09:00 bar 重置一次，后续 10:00 bar 继续累计

#### Scenario: VWAP extended session 开盘重置
- **WHEN** Extended mode 的 `extendedSession` 为 `0400-2000:23456` 且一个 1h chart bar 包含当地 04:00 开盘
- **THEN** VWAP 在该 bar 重置一次并按扩展时段的有效成交量累计

#### Scenario: VWAP 交易时区和夏令时
- **WHEN** regular 或 extended session 开盘时刻在交易所时区遇到夏令时切换
- **THEN** VWAP 按当地 session 开盘重置，UTC 开盘时刻随偏移变化

#### Scenario: VWAP 无效 bar 和零成交量
- **WHEN** OHLC 或成交量无效，或成交量为零
- **THEN** 无效 bar 输出 null 且不改变累计值；零成交量 bar 在已有 VWAP 时输出当前值，否则输出 null

#### Scenario: VWAP 溢出后恢复
- **WHEN** 加权价格、累计值或 VWAP 变为非有限数
- **THEN** 当前 session 剩余 bar 输出 null；下一个 session 重置后有效 bar 可重新产生 VWAP，fallback 模式则在下一本地日期恢复

### Requirement: Pivot Points Standard calculation
Pivot Points Standard SHALL 使用当前数据中前一个非空 exchange-local calendar day 的有效 OHLC 聚合计算下一日的 P、R1–R3 与 S1–S3；exchange timezone 来自计算上下文，缺失或无效时使用 UTC。当前日所有 bar SHALL 输出相同的七个值；第一个数据日因缺少前一日数据输出空值。

#### Scenario: Pivot Points Standard formula
- **WHEN** 前一数据日的最高价为 H、最低价为 L、收盘价为 C
- **THEN** P=`(H+L+C)/3`、R1=`2P-L`、S1=`2P-H`、R2=`P+(H-L)`、S2=`P-(H-L)`、R3=`H+2(P-L)`、S3=`L-2(H-P)`，并从下一 exchange-local date 的第一根 bar 开始对齐输出

#### Scenario: Pivot Points Standard day grouping
- **WHEN** 相同 UTC source bars 在不同时区下跨越不同的本地日期边界
- **THEN** pivots 按 calculation context 的 exchange timezone 分组，显示时区变化不改变计算

#### Scenario: Pivot Points Standard warm-up and invalid bars
- **WHEN** 没有前一数据日，或前一日某 bar 的 HLC 无效
- **THEN** 首个数据日输出空值；无效 HLC 不参与日高低收聚合，只有至少一个有效 HLC 的前一日才生成 pivots

#### Scenario: Pivot Points Standard numeric safety
- **WHEN** 聚合或任一 pivot 公式产生非有限结果
- **THEN** 当日七个输出均为空，其余有效日期的 finite pivots 保持可用

### Requirement: Chaikin Money Flow calculation
Chaikin Money Flow SHALL default to a 20-bar lookback. For each bar, money-flow multiplier SHALL equal `((close-low)-(high-close))/(high-low)` and equal zero when high equals low; CMF SHALL equal the rolling sum of multiplier × volume divided by rolling volume.

#### Scenario: CMF formula and warm-up
- **WHEN** a complete valid window with positive total volume is available
- **THEN** CMF emits the rolling money-flow ratio at the current bar, remains within -1 to 1, and earlier bars are null

#### Scenario: CMF flat range
- **WHEN** a valid bar has equal high and low within a complete window
- **THEN** that bar contributes zero money-flow volume and its volume remains in the window denominator

#### Scenario: CMF invalid data and zero volume
- **WHEN** a window contains non-finite OHLCV, negative volume, high below low, close outside the high-low range, or total volume zero
- **THEN** CMF is null for that window and resumes when a complete valid window with positive total volume is available

#### Scenario: CMF overflow
- **WHEN** a multiplier, money-flow volume, rolling sum or final ratio is non-finite
- **THEN** the affected window is null and other windows are evaluated independently

### Requirement: Chaikin Volatility calculation
Chaikin Volatility SHALL default to a 10-bar EMA length and a 10-bar ROC length. It SHALL compute the percentage change of an EMA of valid `high-low` ranges from the EMA `rocLength` bars earlier. EMA SHALL use a complete-period SMA seed. Invalid ranges SHALL restart warm-up; a zero reference EMA or non-finite result SHALL output null.

#### Scenario: Chaikin Volatility formula and warm-up
- **WHEN** current and lagged EMA values exist and the full EMA/ROC window is valid
- **THEN** output `100 × (currentEMA - previousEMA) / previousEMA` at the current source bar; earlier values are null

#### Scenario: Chaikin Volatility invalid recovery
- **WHEN** a bar has non-finite high/low or `high < low`
- **THEN** the EMA and lag comparison window restart, and output resumes only when all needed values are valid again

#### Scenario: Chaikin Volatility zero reference
- **WHEN** the EMA `rocLength` bars earlier is zero
- **THEN** the output is null and never NaN or infinite

#### Scenario: Chaikin Volatility numeric safety
- **WHEN** range, EMA, percentage change or intermediate arithmetic is non-finite
- **THEN** the affected output is null while other valid windows remain available

### Requirement: Percentage Price Oscillator calculation
PPO SHALL default to fast, slow and signal EMA lengths of 12, 26 and 9. PPO SHALL equal `100 × (fastEMA - slowEMA) / slowEMA`; signal SHALL be an EMA of valid PPO values and histogram SHALL equal PPO minus signal.

#### Scenario: PPO formula and warm-up
- **WHEN** sufficient valid closes produce both EMAs and the signal EMA warms up
- **THEN** PPO, signal and histogram align to input bars; the main PPO line starts when fast and slow EMAs are valid, while signal and histogram start only after the signal period is available

#### Scenario: PPO zero denominator and invalid data
- **WHEN** the slow EMA is zero or required close data is invalid
- **THEN** PPO is null; signal warm-up restarts after the gap and resumes after a complete valid signal period

#### Scenario: PPO finite signed values
- **WHEN** valid fast and slow EMA values produce negative, zero or positive PPO values
- **THEN** the ratio is not clamped to fixed bounds and all emitted PPO, signal and histogram values are finite

### Requirement: Williams %R calculation
Williams %R SHALL 默认使用 14-bar lookback，并根据当前 close 在滚动最高 high 与最低 low 之间的位置计算为 `-100 * (highestHigh - close) / (highestHigh - lowestLow)`。平坦区间输出 -50；预热不足或无效 OHLC 窗口输出空值，值域限定为 -100 至 0。

#### Scenario: Williams %R formula and bounds
- **WHEN** lookback 窗口包含完整有效 OHLC bars 且最高价高于最低价
- **THEN** 输出范围为 -100 到 0，当前 close 位于最高价时输出 0，位于最低价时输出 -100

#### Scenario: Williams %R warm-up, flat range and invalid data
- **WHEN** 窗口不足、窗口最高价等于最低价，或必要 OHLC 无效
- **THEN** 窗口不足或无效时输出空值并在连续有效 bars 满足周期后恢复；平坦窗口输出 -50

### Requirement: Accumulation/Distribution Line calculation
Accumulation/Distribution Line SHALL 无输入参数，并使用 money-flow multiplier × volume 累计得到 ADL。Multiplier 为 `((close-low)-(high-close))/(high-low)`；平坦 high-low range 的 multiplier 为 0。

#### Scenario: ADL formula and initial value
- **WHEN** 计算有效 OHLCV bar
- **THEN** 首个有效 ADL 等于该 bar 的 money-flow volume；后续 ADL 等于此前累计值加当前 money-flow volume

#### Scenario: ADL flat range and invalid recovery
- **WHEN** high 等于 low，或 OHLCV 无效后出现后续有效 bar
- **THEN** 平坦区间不改变累计值；无效 bar 输出空值且保留累计值，下一有效 bar 加入当前资金流后恢复输出

#### Scenario: ADL overflow
- **WHEN** money-flow volume 或累计值计算产生非有限结果
- **THEN** 当前 bar 输出空值且将累计值重置为零，后续有效 bar 可重新累计

### Requirement: 指标叠加与副图布局
SMA、EMA、Bollinger Bands、Parabolic SAR、Keltner Channels、Donchian Channels 与 Supertrend SHALL 叠加于价格主图并使用主图统一的价格映射。RSI、MACD、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index 与 On-Balance Volume SHALL 各自拥有独立副图和自动数值轴；Stochastic Oscillator 与 MFI SHALL 显示 0–100 范围及 20/80 参考线；Aroon SHALL 使用固定 0–100 范围并显示 30/70 参考线；ATR 数值轴 SHALL 不低于零；CCI 数值轴 SHALL 至少覆盖 -100 至 100，并显示 -100 和 100 参考线；ROC 与 OBV 数值轴 SHALL 包含零并绘制零基线。Volume SHALL 以从零基线延伸的直方图显示，按源 OHLC 收盘方向区分上涨色和下跌色。所有窗格共享横向时间视野、周期切换与十字光标时间位置。副图 SHALL 可见且仅在存在对应实例时占用空间。

#### Scenario: 主图叠加
- **WHEN** 添加 EMA 与 Bollinger Bands
- **THEN** 两个指标绘制于价格窗格内且不覆盖蜡烛和成交量的视觉层级

#### Scenario: 多个副图
- **WHEN** 同时添加 RSI 和 MACD
- **THEN** 显示两个纵向堆叠的副图，每个窗格具有自己的数值刻度和图例

#### Scenario: 横向联动
- **WHEN** 平移、缩放或切换周期
- **THEN** 所有副图与价格主图显示相同时间范围

#### Scenario: Volume histogram pane
- **WHEN** 添加 Volume 指标
- **THEN** 显示独立成交量刻度的副图；上涨和平收柱使用上涨色，下跌柱使用下跌色，主图原有成交量叠加保持不变

#### Scenario: Stochastic pane and reference levels
- **WHEN** 添加 Stochastic Oscillator
- **THEN** 单独显示具有 0、20、80、100 参考刻度的副图，%K 与 %D 线随公共时间轴联动

#### Scenario: Aroon pane and reference levels
- **WHEN** 添加 Aroon Indicator
- **THEN** 单独显示 Aroon Up/Down 两条线，固定 0–100 数值轴并绘制 30 和 70 参考线

#### Scenario: ATR separate pane
- **WHEN** 添加 Average True Range
- **THEN** 显示独立自动数值轴的 ATR 线副图，并与其它副图共享横向视野

#### Scenario: CCI pane and reference levels
- **WHEN** 添加 Commodity Channel Index
- **THEN** 显示独立 CCI 线副图，数值轴涵盖 -100 至 100，并绘制 -100 和 100 参考线

#### Scenario: ROC pane and zero baseline
- **WHEN** 添加 Rate of Change
- **THEN** 显示独立 ROC 线副图，数值轴包含零，零线分隔正向与负向百分比变化

#### Scenario: MFI pane and reference levels
- **WHEN** 添加 Money Flow Index
- **THEN** 显示独立的 0–100 MFI 线副图，并绘制 20 和 80 参考线

#### Scenario: OBV separate pane and zero baseline
- **WHEN** 添加 On-Balance Volume
- **THEN** 显示独立累计成交量线副图和零基线，与其它窗格共享横向视野

#### Scenario: Parabolic SAR price overlay
- **WHEN** 添加 Parabolic SAR
- **THEN** SAR line overlays the price plot using the price scale and remains aligned with candle time positions

#### Scenario: Keltner Channels price overlay
- **WHEN** 添加 Keltner Channels
- **THEN** EMA center 与 upper/lower ATR bands 显示在价格主图，与蜡烛共用价格轴

#### Scenario: Donchian Channels price overlay
- **WHEN** 添加 Donchian Channels
- **THEN** upper, middle and lower lines appear in the price pane on the shared price scale without allocating a separate pane

#### Scenario: Supertrend price overlay
- **WHEN** 添加 Supertrend
- **THEN** active Supertrend band appears in the price pane on the shared price scale without allocating a separate pane

### Requirement: Resizable indicator panes
When separate indicator panes are visible, the chart SHALL provide an accessible horizontal separator between the price pane and the first indicator pane, and between adjacent indicator panes. Dragging a separator SHALL resize its neighboring panes while keeping the price pane at least 120 CSS pixels high and each indicator pane between 48 and 140 CSS pixels. Resizing SHALL NOT change chart data or the horizontal time viewport.

#### Scenario: Resize the price and first indicator pane
- **WHEN** drag the separator between the price pane and the first indicator pane
- **THEN** the price pane and first indicator pane change height in opposite directions while other panes remain unchanged

#### Scenario: Resize adjacent indicator panes
- **WHEN** drag a separator between two indicator panes
- **THEN** only those two panes change height in opposite directions

#### Scenario: Resize with the keyboard
- **WHEN** focus a separator and press ArrowUp or ArrowDown
- **THEN** its neighboring pane heights change by one step, the separator reports its current value, and focus remains on it

#### Scenario: Enforce pane height limits
- **WHEN** drag or keyboard-resize past a pane's supported limits or the minimum price-pane height
- **THEN** the affected pane stops at its limit and the remaining panes stay visible

#### Scenario: Preserve proportions after container resize
- **WHEN** the chart container resizes after indicator panes have been adjusted
- **THEN** the panes retain their relative height proportions subject to the supported min/max bounds

#### Scenario: Save and restore indicator pane proportions
- **WHEN** save and reload a chart layout after resizing indicator panes
- **THEN** the saved relative pane heights are restored; older layouts without pane-height data use the default equal allocation

#### Scenario: Omit separators without indicator panes
- **WHEN** no separate indicator pane is visible
- **THEN** no indicator-pane resize separator is rendered or keyboard-focusable

### Requirement: Stochastic RSI pane and references
Stochastic RSI SHALL render %K and %D as lines in a separate pane with a fixed 0–100 scale and 20/80 reference levels.

#### Scenario: Stochastic RSI pane
- **WHEN** 添加 Stochastic RSI
- **THEN** %K 与 %D 显示在独立同步副图，数值轴固定为 0–100 并显示 20/80 参考线

### Requirement: Volume Weighted Moving Average price overlay
VWMA SHALL render as a line overlay on the price pane using the shared price scale and candle time positions.

#### Scenario: VWMA overlay
- **WHEN** Volume Weighted Moving Average is added
- **THEN** its line appears in the price pane and no separate pane is allocated

### Requirement: VWAP price overlay
VWAP SHALL 作为折线叠加在价格窗格，使用共享价格轴并与蜡烛的时间位置对齐。

#### Scenario: VWAP 价格叠加
- **WHEN** 添加 VWAP
- **THEN** 价格序列上显示按本地日期重置的 VWAP 折线，不新增独立窗格

### Requirement: Pivot Points Standard overlay
Pivot Points Standard SHALL render P、R1–R3 与 S1–S3 as seven horizontal lines over the price pane, aligned to source bar times and using the shared price scale. It SHALL have no inputs.

#### Scenario: Pivot Points Standard price overlay
- **WHEN** 添加 Pivot Points Standard 且前一数据日有效
- **THEN** 七条当日 levels 显示在价格主图且不占用独立副图，当前 price scale 改变时保持价格对齐

### Requirement: Hull Moving Average price overlay
HMA SHALL render as a line overlay on the price pane using the shared price scale and candle time positions.

#### Scenario: HMA price overlay
- **WHEN** Hull Moving Average is added
- **THEN** its line appears in the price pane without allocating a separate pane

### Requirement: Williams %R pane and reference levels
Williams %R SHALL 在独立副图使用固定 -100 到 0 的数值轴，并在 -80 与 -20 绘制参考线；副图 SHALL 与价格主图共享横向视野。

#### Scenario: Williams %R pane
- **WHEN** 添加 Williams %R
- **THEN** 显示独立曲线副图，纵轴范围为 -100 至 0，并绘制 -80 与 -20 参考线

### Requirement: Accumulation/Distribution Line pane
Accumulation/Distribution Line SHALL 在独立副图显示单线，并使数值轴包含零和绘制零基线；副图 SHALL 与价格主图共享横向视野。

#### Scenario: ADL separate pane and zero baseline
- **WHEN** 添加 Accumulation/Distribution Line
- **THEN** 显示独立累计线副图，数值轴包含零且绘制零基线

### Requirement: Chaikin Oscillator pane and zero baseline
Chaikin Oscillator SHALL 在独立副图显示单线，数值轴 SHALL 包含零并绘制零基线；副图 SHALL 与价格主图共享横向视野。

#### Scenario: Chaikin Oscillator zero baseline pane
- **WHEN** 添加 Chaikin Oscillator
- **THEN** 显示独立的 signed oscillator 线副图，其轴包含零并绘制零基线

### Requirement: Chaikin Volatility pane and zero baseline
Chaikin Volatility SHALL render as one line in its own pane. Its automatic scale SHALL include zero, and the pane SHALL draw a visible zero baseline.

#### Scenario: Chaikin Volatility pane
- **WHEN** add Chaikin Volatility with positive and negative output values
- **THEN** the oscillator appears in a synchronized separate pane, negative and positive values straddle a visible zero line, and the main price pane remains unchanged

### Requirement: Chaikin Money Flow pane
Chaikin Money Flow SHALL render as a single line in a separate pane with an automatically scaled signed axis that includes zero and draws a zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: CMF signed pane
- **WHEN** Chaikin Money Flow is added
- **THEN** its line appears in a synchronized separate pane with positive and negative values centered around a visible zero baseline

### Requirement: Percentage Price Oscillator pane
PPO SHALL render PPO and signal as lines and histogram as columns in a separate signed pane; the pane's scale SHALL include zero and show a zero baseline.

#### Scenario: PPO pane and baseline
- **WHEN** Percentage Price Oscillator is added
- **THEN** PPO, signal and histogram appear in a synchronized separate pane with positive and negative values around a visible zero baseline

### Requirement: Elder Force Index pane and zero baseline
Elder's Force Index SHALL display as a single line in a separate pane with an automatically scaled signed axis that includes zero and draws a zero baseline. The pane SHALL share horizontal time navigation with the price chart.

#### Scenario: Force Index signed pane
- **WHEN** 添加 Elder's Force Index
- **THEN** 显示独立曲线副图，正负值围绕零轴显示且与价格 bars 时间对齐

### Requirement: Price Volume Trend pane
PVT SHALL render as a single line in a separate pane with an automatically scaled signed axis that includes zero and draws a zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: PVT signed pane
- **WHEN** Price Volume Trend is added
- **THEN** its line appears in a synchronized separate pane with positive and negative values centered around a visible zero baseline

### Requirement: Aroon pane and reference guides
Aroon Up and Down SHALL render as two lines in a separate pane with a fixed 0–100 scale and horizontal guides at 30 and 70; the pane SHALL share the chart's horizontal time view.

#### Scenario: Aroon separate pane
- **WHEN** Aroon Indicator is added
- **THEN** Up and Down lines appear in a separate synchronized pane with 0, 30, 70 and 100 scale references

### Requirement: ADX pane and reference level
ADX, +DI and −DI SHALL render as three lines in a fixed 0–100 separate pane with a horizontal reference guide at 25 and a visible zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: ADX signed-direction pane
- **WHEN** Average Directional Index is added
- **THEN** ADX, +DI and −DI appear in a synchronized pane with 0–100 scale labels and the 25 guide

### Requirement: TSI pane and reference levels
TSI and signal SHALL render as two lines in a fixed -100 to 100 separate pane with zero and ±25 reference guides; the pane SHALL share the chart's horizontal time view.

#### Scenario: TSI bounded signed pane
- **WHEN** True Strength Index is added
- **THEN** TSI and signal appear in a synchronized pane with -100, -25, 0, 25 and 100 scale references

### Requirement: Chande Momentum Oscillator pane and reference levels
CMO SHALL render as a single line in a fixed -100 to 100 separate pane with zero and ±50 reference guides; the pane SHALL share the chart's horizontal time view.

#### Scenario: CMO bounded signed pane
- **WHEN** Chande Momentum Oscillator is added
- **THEN** its line appears in a synchronized pane with -100, -50, 0, 50 and 100 scale references

### Requirement: Choppiness Index pane and reference guides
CHOP SHALL render as one line in a fixed 0–100 separate pane with horizontal guides at 38.2 and 61.8; the pane SHALL share the chart's horizontal time view.

#### Scenario: CHOP bounded pane
- **WHEN** Choppiness Index is added
- **THEN** its line appears in a synchronized pane with 0 and 100 scale boundaries and 38.2/61.8 reference guides

### Requirement: Bollinger %B pane and reference guides
Bollinger %B SHALL render as one line in a synchronized separate pane whose scale includes 0 and 1, with reference guides at 0 and 1. Values outside that interval SHALL remain visible.

#### Scenario: %B reference pane
- **WHEN** Bollinger %B is added
- **THEN** its line appears in a synchronized pane with 0 and 1 reference guides, extending the scale to display overshoot values

### Requirement: Bollinger Bandwidth pane
Bollinger Bandwidth SHALL render as one line in a synchronized separate pane with a visible zero baseline; the pane scale SHALL include zero and all finite output values.

#### Scenario: Bandwidth zero baseline
- **WHEN** Bollinger Bandwidth is added
- **THEN** its line appears in a synchronized pane on a scale that includes a visible zero baseline

### Requirement: KAMA overlay
KAMA SHALL render as a single line over the price plot using the main price scale and synchronized time view.

#### Scenario: KAMA price overlay
- **WHEN** Kaufman's Adaptive Moving Average is added
- **THEN** its line overlays the candles without creating a separate pane

### Requirement: Vortex Indicator pane and reference
Vortex Indicator SHALL render +VI and −VI as two lines in a separate autoscaled pane whose scale includes 0 and 1, with a horizontal reference guide at 1.0; values above 1 SHALL remain visible.

#### Scenario: Vortex reference pane
- **WHEN** Vortex Indicator is added
- **THEN** both lines appear in a synchronized pane with the 1.0 guide and a scale that preserves values above 1

### Requirement: Awesome Oscillator pane
AO SHALL render as a histogram in a separate pane with a visible zero baseline and a scale that includes all finite positive and negative values.

#### Scenario: AO signed histogram
- **WHEN** Awesome Oscillator is added
- **THEN** its histogram extends above and below zero in a synchronized pane without clipping finite values

### Requirement: Ultimate Oscillator pane and reference guides
Ultimate Oscillator SHALL render as a single line in a fixed 0–100 separate pane with horizontal guides at 30 and 70 and a zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: Ultimate Oscillator bounded pane
- **WHEN** Ultimate Oscillator is added
- **THEN** its line appears in a synchronized pane with 0, 30, 70 and 100 scale references

### Requirement: TRIX pane
TRIX and signal SHALL render as two lines in a separate signed pane with an automatically scaled axis that includes zero and a visible zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: TRIX signed pane
- **WHEN** TRIX is added
- **THEN** TRIX and signal lines appear in a synchronized pane with positive and negative values around a visible zero baseline

### Requirement: 指标图例与设置
每个活动指标 SHALL 在图例显示名称与当前所指 K 线的输出值；指针离开后恢复最新可计算值。图例项 SHALL 提供设置与移除入口；预热中的空值显示占位符，不显示 NaN 或 Infinity。

#### Scenario: 指标值跟随十字光标
- **WHEN** 指针移动至某个预热完成的 K 线
- **THEN** 图例显示该时间点计算值；指针离开后显示最后一根有效计算值

#### Scenario: 移除副图
- **WHEN** 移除 RSI 实例
- **THEN** RSI 图例与副图一同消失，其余指标和时间轴保持同步

### Requirement: 指标计算与数据生命周期
指标 SHALL 使用当前品种、周期聚合后的原始 OHLCV 顺序计算，不受图表样式转换影响。历史前取、周期切换、品种切换和实时更新 SHALL 使对应指标重算或失效清理；主题切换和平移 SHALL 保留实例配置。非有限输入 SHALL 产生空值并保持剩余图表可用。

#### Scenario: 样式切换
- **WHEN** 在 Heikin Ashi 与普通蜡烛之间切换
- **THEN** 指标数值保持基于相同原始聚合收盘计算

#### Scenario: 品种切换清理
- **WHEN** 切换到另一 symbol
- **THEN** 指标配置保留，按新品种数据重算，旧品种计算结果不显示

### Requirement: 绘图对象坐标与生命周期
每个实例的绘图对象 SHALL 由唯一 id、类型、UTC 时间锚点、原始价格锚点、样式及可见/锁定状态组成。坐标在当前价格轴模式中输入并反变换为原始价格保存；缩放、平移、周期切换、图表样式和价格轴模式变化 SHALL 保持对象在相同时间与原始价格。数据源或品种切换 SHALL 清除对象，主题变化 SHALL 保留对象。

#### Scenario: 坐标跨视图保留
- **WHEN** 在某时间和价格画趋势线后切换周期、主题及对数轴
- **THEN** 锚点仍对应同一 UTC 时间和原始价格

#### Scenario: 品种切换清除
- **WHEN** 切换到另一 symbol 或数据源
- **THEN** 原品种绘图不显示在新图表中

### Requirement: Edit line drawing color and width
Object Tree SHALL offer a Settings action for Trend line, Arrow line, Polyline, Curve, Double Curve, Horizontal line, Horizontal Ray, Vertical line, Cross line, Extended line and Ray. The editor SHALL show the selected drawing's current color, line width and line pattern and allow setting color, width from 0.5 to 8 CSS pixels, and one of Solid, Dashed or Dotted. Other drawing types SHALL not expose this line-style editor.

#### Scenario: Open line drawing style settings
- **WHEN** select a supported line drawing in Object Tree and choose Settings
- **THEN** an accessible editor shows its current color, line width and line pattern

#### Scenario: Keep settings limited to line drawings
- **WHEN** select Brush, Highlighter, a marker or a non-line shape in Object Tree
- **THEN** no line color/width/pattern Settings action is offered

#### Scenario: Choose a line pattern
- **WHEN** choose Dashed or Dotted for a supported line drawing
- **THEN** each of its line paths renders using that pattern while keeping its color, width and anchors

### Requirement: Save or cancel line drawing style edits
Saving line drawing settings SHALL update the selected drawing's color, line width and line pattern without changing its anchors or chart view. The style change SHALL create one undoable change and persist through layout save/load. New line drawings and older layouts without a line pattern SHALL use Solid. Cancel SHALL leave the drawing and history unchanged.

#### Scenario: Save a line drawing style
- **WHEN** change a line's color, width or pattern, then save
- **THEN** the selected drawing rerenders with the new style, keeps its anchors, and Undo restores the prior style

#### Scenario: Cancel a line drawing style edit
- **WHEN** change draft style values and cancel
- **THEN** the drawing and history remain unchanged

#### Scenario: Persist a line drawing style
- **WHEN** save and reload a layout containing an edited line drawing
- **THEN** its saved color, line width and pattern are restored

#### Scenario: Load a layout without a line pattern
- **WHEN** load a layout saved before line patterns were supported
- **THEN** its line drawings use Solid and retain their saved color, width and anchors

### Requirement: Save a line tool style as a session default
The line-style editor SHALL let users opt to use the saved color, width and pattern as the default for future drawings of the same supported line tool. The default SHALL apply only within the current chart component instance, SHALL not alter existing drawings or become part of Undo/Redo, and SHALL be stored with a chart layout when that layout is saved.

#### Scenario: Set a default for one line tool
- **WHEN** save a supported line's style with Use for future drawings of this type enabled
- **THEN** subsequently committed drawings of that same tool type use the saved color, width and pattern; drawings of other types and existing drawings remain unchanged

#### Scenario: Save a style without changing the default
- **WHEN** save a line style with Use for future drawings of this type disabled
- **THEN** only the selected drawing changes and the tool's current default remains unchanged

#### Scenario: Persist defaults in a chart layout
- **WHEN** save and load a layout after setting a line tool style default
- **THEN** the restored layout applies that default to subsequently created drawings of the same tool type

#### Scenario: Load a layout without saved defaults
- **WHEN** load a layout that has no line-tool default field
- **THEN** current per-tool overrides are cleared and future drawings use built-in defaults

#### Scenario: Restore different defaults from different layouts
- **WHEN** save two layouts with different defaults for the same line tool and load each layout
- **THEN** subsequently created lines use the default stored in the currently loaded layout

### Requirement: Reset a line tool session default
Object Tree SHALL offer an action to clear a supported line tool's default when one exists. Clearing a default SHALL restore the built-in style for subsequent drawings of that tool, SHALL not modify existing drawings, and SHALL be reflected when the chart layout is saved.

#### Scenario: Reset a line tool default
- **WHEN** clear a supported line tool's default
- **THEN** future drawings of that type use the built-in theme color, width and Solid pattern while existing drawings keep their styles

#### Scenario: Reset defaults in a saved layout
- **WHEN** clear a line tool default, save the layout and load it again
- **THEN** that tool has no saved override and future drawings use its built-in style

#### Scenario: Reset defaults on a new chart instance
- **WHEN** unmount a chart component and mount a new instance without restoring a layout containing defaults
- **THEN** no line tool session defaults from the prior instance are applied

### Requirement: 创建趋势线与射线
Trend line 和 Ray SHALL 由两个时间/价格锚点确定。按下首点后显示随指针更新的预览，第二次激活确认对象；Escape 取消预览。Trend line 仅连接两锚点，Ray 从第一锚点沿两点方向延伸到当前可视时间右边缘。

#### Scenario: 创建趋势线
- **WHEN** 选择 Trend line 并在两个不同时间/价格位置依次激活
- **THEN** 创建连接两锚点的趋势线，预览在第二次激活前跟随指针

#### Scenario: 创建射线和取消预览
- **WHEN** 选择 Ray 放置第一点后按 Escape
- **THEN** 不创建对象且清除预览；重新绘制并确认后射线延伸至可视图表右侧

### Requirement: Arrow line drawing
Line drawing tools and Quick Search SHALL provide Arrow line, distinct from the one-point Arrow marker in Icons. 两个相距至少 2 CSS px 的 UTC/原始价格锚点 SHALL 定义箭线起点和箭头尖端。首点之后，预览 SHALL 跟随指针；第二点 SHALL 提交箭头指向第二锚点的线段，且不改变图表视野。

#### Scenario: 放置 Arrow line
- **WHEN** 选择 Arrow line，依次放置起点和箭头尖端
- **THEN** 创建箭头朝向第二锚点的持久线段，除非开启 Stay in drawing mode，否则返回 Cursor

#### Scenario: 取消 Arrow line 预览
- **WHEN** 放置首点后、放置箭头尖端前按 Escape
- **THEN** 预览消失，不创建 Arrow line 对象或历史步骤

#### Scenario: 忽略重合的 Arrow line 锚点
- **WHEN** 确认的箭头尖端距离起点小于 2 CSS px
- **THEN** 不创建 Arrow line 对象或历史步骤

### Requirement: Arrow line editing and lifecycle
已提交的 Arrow line SHALL 支持整体移动或分别编辑两个端点；箭头尖端 SHALL 保持在第二锚点。对象 SHALL 遵守现有选择、锁定/隐藏、删除、Undo/Redo、布局持久化和品种/数据源清理行为。

#### Scenario: 编辑 Arrow line 方向
- **WHEN** 拖动任一端点或线段主体
- **THEN** 箭线和箭头跟随更新后的原始价格/时间锚点

#### Scenario: 持久化和清理 Arrow line
- **WHEN** 保存/加载布局、Undo/Redo 变更或切换品种/数据源
- **THEN** 两个锚点和箭头方向在历史/布局中保留，切换来源时与图表本地绘图一起清除

### Requirement: Curve placement and geometry
Line drawing tools and Quick Search SHALL provide Curve. Three UTC/raw-price anchors SHALL define the start, end and quadratic control point. Curve SHALL render as a smooth open path without fill. After each anchor, preview SHALL follow the pointer; the third point SHALL commit the curve without changing the chart view.

#### Scenario: Create a Curve
- **WHEN** select Curve and place a start, end and control point
- **THEN** a smooth open curve connects the start and end, bending toward the control point

#### Scenario: Preview and cancel a Curve
- **WHEN** place fewer than three anchors, move the pointer, then press Escape
- **THEN** the preview follows the pointer and Escape creates no Curve object or history step

### Requirement: Curve editing and lifecycle
A committed Curve SHALL allow editing its start, end and control point independently and moving the whole curve. The path SHALL recalculate from the three anchors and follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit the Curve control point
- **WHEN** drag the control-point handle or either endpoint
- **THEN** the curve updates from the changed anchor while the other anchors remain fixed

#### Scenario: Persist and clear a Curve
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** all three anchors persist through history/layout and the Curve is cleared with chart-local drawings on source changes

### Requirement: Double Curve placement and geometry
Line drawing tools and Quick Search SHALL provide Double Curve, distinct from the single Curve tool. Four UTC/raw-price anchors SHALL define two shared endpoints and two independent control points. Double Curve SHALL render two smooth open quadratic paths, each using its own control point, without fill. After each anchor, preview SHALL follow the pointer; the fourth point SHALL commit both curves without changing the chart view.

#### Scenario: Create a Double Curve
- **WHEN** select Double Curve and place two endpoints followed by two control points
- **THEN** two smooth open curves connect the shared endpoints and bend independently toward their respective control points

#### Scenario: Preview and cancel a Double Curve
- **WHEN** place fewer than four anchors, move the pointer, then press Escape
- **THEN** the preview updates from the pending anchors and Escape creates no Double Curve object or history step

### Requirement: Double Curve editing and lifecycle
A committed Double Curve SHALL allow editing each endpoint and control point independently and moving both curves together. Both paths SHALL recalculate from the four anchors and follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit either Double Curve control point
- **WHEN** drag one control-point handle or either endpoint
- **THEN** both paths remain connected at their shared endpoints and the selected curve updates from its changed anchor

#### Scenario: Persist and clear a Double Curve
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** all four anchors persist through history/layout and both curves are cleared with chart-local drawings on source changes

### Requirement: 创建水平线与矩形
Horizontal line SHALL 由一次主窗格激活创建并跨越整个价格绘图区。Rectangle SHALL 由相对角的两个时间/价格锚点创建，预览随指针更新。两类对象 SHALL 捕获原始价格值，受价格轴倒置和模式变化影响时不改变价格。

#### Scenario: 创建水平线
- **WHEN** 选择 Horizontal line 并在主窗格某价格位置激活
- **THEN** 在该原始价格显示贯穿价格绘图区的水平线

#### Scenario: 创建矩形
- **WHEN** 选择 Rectangle 并按下、拖动和确认对角端点
- **THEN** 绘出边界对应两组时间和价格的矩形，移动视窗后仍锚定这些值

### Requirement: Horizontal Ray drawing
The Trend line tools SHALL provide Horizontal Ray. Clicking the price plot SHALL create a persistent one-anchor price level that begins at the anchor's UTC time and extends horizontally to the visible right plot edge without changing the view. The anchor SHALL use raw price and remain editable; the ray SHALL follow existing drawing selection, history, layout and lifecycle behavior.

#### Scenario: Create a Horizontal Ray
- **WHEN** select Horizontal Ray and click a time/price point in the price plot
- **THEN** a horizontal segment starts at that time and price and extends to the visible right edge; Cursor becomes active unless Stay in drawing mode is enabled

#### Scenario: Move or edit a Horizontal Ray
- **WHEN** drag its body or anchor handle
- **THEN** the UTC start time and raw price update while the segment remains horizontal and extends rightward

#### Scenario: Horizontal Ray lifecycle
- **WHEN** lock/hide/delete, undo/redo, save/load a layout or change symbol/data source
- **THEN** the Horizontal Ray follows existing drawing-object state, history, layout and cleanup behavior

### Requirement: Vertical line drawing
Line drawing tools SHALL provide Vertical line. Selecting the tool and clicking the price plot SHALL create a vertical line across the plot at that UTC time using one time/raw-price anchor, without changing the view. The line's visible position SHALL depend on time rather than price, and its drawing state SHALL follow existing object lifecycle behavior.

#### Scenario: Create a vertical line
- **WHEN** select Vertical line and click a time/price point in the price plot
- **THEN** an anchored vertical line spans the full price plot at that time and Cursor becomes active unless Stay in drawing mode is enabled

#### Scenario: Move and edit a vertical line
- **WHEN** select a vertical line and drag it horizontally or drag its handle
- **THEN** its UTC time changes while the line continues to span the price plot

#### Scenario: Price scale and lifecycle
- **WHEN** change price scale, save/load a layout, undo/redo, lock/hide/delete or change symbol/data source
- **THEN** the line retains its time position across scale changes and follows existing drawing-object state, history, layout and cleanup behavior

### Requirement: Extended line drawing
Line drawing tools SHALL provide Extended line. Two time/raw-price anchors SHALL define a straight line projected to both visible horizontal plot edges; both original anchor handles remain editable. The extension SHALL follow the two anchors through viewport and price-scale changes without changing the view.

#### Scenario: Create and extend a line
- **WHEN** select Extended line and confirm two distinct time/price anchors
- **THEN** the line passes through both anchors and extends across the visible plot in both directions

#### Scenario: Vertically aligned anchors
- **WHEN** the two Extended line anchors share the same UTC time
- **THEN** the extension is a vertical line at that time spanning the price plot

#### Scenario: Edit and preserve the line
- **WHEN** drag either endpoint or the line body, then change the price scale or save/load a layout
- **THEN** the line remains collinear with its updated UTC/raw-price anchors and follows existing drawing history and layout behavior

### Requirement: Cross line drawing
Line drawing tools SHALL provide Cross line. Selecting the tool and clicking the price plot SHALL create intersecting horizontal price and vertical UTC-time guides at one raw-price/time anchor, without changing the view. Both guides SHALL span their respective full plot dimensions and move together with the anchor.

#### Scenario: Create a Cross line
- **WHEN** select Cross line and click a price/time point in the price plot
- **THEN** full-width and full-height guides intersect at the clicked point and Cursor becomes active unless Stay in drawing mode is enabled

#### Scenario: Move and edit a Cross line
- **WHEN** select a Cross line and drag its body or anchor handle
- **THEN** both guides move together and their intersection follows the new time/raw-price anchor

#### Scenario: Cross line lifecycle
- **WHEN** change price-scale mode, save/load a layout, undo/redo, lock/hide/delete or change symbol/data source
- **THEN** both guides remain synchronized and follow existing drawing-object state, history, layout and cleanup behavior

### Requirement: Trend-Based Fibonacci Extension drawing
The drawing toolbar SHALL provide a Trend-Based Fib Extension tool. Three UTC/raw-price anchors SHALL define impulse start, impulse end and pullback origin. The tool SHALL project horizontal levels at ratios 0, 0.618, 1, 1.618 and 2.618 from the pullback in the impulse direction, with ratio and target-price labels, extending from the pullback time to the visible right plot edge. Log-scale projection SHALL use log-price distance and omit invalid non-positive levels.

#### Scenario: Create a bullish extension
- **WHEN** place an impulse start, a higher impulse end and a pullback point
- **THEN** target levels project upward from the pullback and the 0 level passes through the pullback price

#### Scenario: Create a bearish extension
- **WHEN** place an impulse start, a lower impulse end and a pullback point
- **THEN** target levels project downward from the pullback in the impulse direction

#### Scenario: Preview, cancel and commit
- **WHEN** place fewer than three anchors, move the pointer, and press Escape; then place all three anchors
- **THEN** the preview follows each stage, Escape creates no object or history step, and the completed tool creates one drawing without changing the view

#### Scenario: Edit and persist extension anchors
- **WHEN** move the extension body or drag any of its three anchors, then save/load the layout or change symbol/data source
- **THEN** target levels recalculate from the anchors; history, layout and lifecycle follow existing drawing-object behavior

### Requirement: Fibonacci Fan drawing
The drawing toolbar and Quick Search SHALL provide Fibonacci Fan. Two UTC/raw-price anchors SHALL define the fan origin and endpoint. The tool SHALL draw forward rays through the endpoint-time prices at ratios 38.2%, 50% and 61.8%, with ratio and target-price labels. Linear price modes SHALL interpolate raw price; log mode SHALL interpolate log price.

#### Scenario: Create a rising Fibonacci Fan
- **WHEN** place an origin and a later endpoint at a higher price
- **THEN** three rays start at the origin, pass through the projected ratio prices at the endpoint time, extend to the visible right plot edge and show labels

#### Scenario: Create a falling Fibonacci Fan
- **WHEN** place an origin and a later endpoint at a lower price
- **THEN** the same three ratios project between origin and endpoint and the rays extend in the endpoint direction

#### Scenario: Preview, cancel and commit
- **WHEN** place the first anchor, move the pointer, and press Escape; then place both anchors
- **THEN** the preview follows the pointer, Escape creates no object or history step, and two anchors commit one fan without changing the view

#### Scenario: Active price scale interpolation
- **WHEN** draw a Fibonacci Fan in a linear or logarithmic price mode
- **THEN** each ratio target uses linear raw-price interpolation or geometric interpolation in log mode respectively; invalid non-positive log targets are omitted

#### Scenario: Edit and persist Fibonacci Fan
- **WHEN** select the fan and move its body or either anchor, then undo/redo or save/load a layout
- **THEN** all rays and labels recalculate from the two anchors and follow existing drawing history and layout behavior

### Requirement: Fibonacci Arcs geometry
The drawing toolbar and Quick Search SHALL provide Fibonacci Arcs. Two UTC/raw-price anchors SHALL define an origin and trend direction. The tool SHALL draw forward semicircular arcs centered at the origin with radii 38.2%, 50% and 61.8% of the current chart-space distance between anchors; each arc SHALL cross the origin-to-endpoint trend line at its ratio and show the ratio and raw price at that intersection.

#### Scenario: Create rising and falling Fibonacci Arcs
- **WHEN** place two distinct anchors with rising or falling price direction
- **THEN** three forward arcs curve from the first anchor and cross the trend line at 38.2%, 50% and 61.8% of its distance

#### Scenario: Recalculate arcs after scale changes
- **WHEN** pan, zoom, or change the active price-scale mode
- **THEN** arcs recalculate from unchanged UTC/raw-price anchors and labels remain aligned with their trend-line intersection prices

#### Scenario: Reject coincident anchors
- **WHEN** both anchors map to the same chart point or contain invalid log-price values
- **THEN** no Fibonacci Arcs object or history step is created

### Requirement: Fibonacci Arcs preview and lifecycle
Fibonacci Arcs SHALL store two UTC/raw-price anchors. After the first anchor, preview geometry SHALL follow the pointer; the second anchor SHALL commit the drawing. Escape SHALL cancel an incomplete preview. Users SHALL be able to move the arc set or edit either anchor; arcs and labels SHALL recalculate and follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Preview, cancel and commit Fibonacci Arcs
- **WHEN** place an origin, move the pointer to preview an endpoint, press Escape, then place both anchors
- **THEN** Escape creates no object or history step, and the completed drawing creates one arc set without changing the chart view

#### Scenario: Edit and persist Fibonacci Arcs
- **WHEN** drag the arc set or either anchor, then undo/redo or save/load a layout
- **THEN** arcs and labels recalculate from both anchors and follow existing drawing history and layout behavior

### Requirement: Fibonacci Circles drawing
The drawing toolbar and Quick Search SHALL provide Fibonacci Circles. Two UTC/raw-price anchors SHALL define a circle center and radius reference. The tool SHALL draw full screen-space circles centered at the first anchor with radii 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236 and 4.618 times the anchor distance, with ratio and raw-price labels at each circle's baseline intersection.

#### Scenario: Project the eleven default circles
- **WHEN** place two distinct anchors
- **THEN** eleven full circles render, the 1.0 circle passes through the second anchor, and every circle shows its ratio and intersection price

#### Scenario: Follow the active chart scale
- **WHEN** pan, zoom, or change the active price-scale mode
- **THEN** circles recalculate from unchanged UTC/raw-price anchors and labels remain at the corresponding baseline intersections

#### Scenario: Reject coincident or invalid log anchors
- **WHEN** both anchors map to the same chart point or either log-scale anchor has a non-positive price
- **THEN** no Fibonacci Circles object or history step is created

### Requirement: Fibonacci Circles preview and lifecycle
Fibonacci Circles SHALL store two UTC/raw-price anchors. After the first anchor, preview geometry SHALL follow the pointer; the second anchor SHALL commit the drawing. Escape SHALL cancel an incomplete preview. Users SHALL be able to move the circle set or edit either anchor; circles and labels SHALL recalculate and follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Preview, cancel and commit Fibonacci Circles
- **WHEN** place a center, move the pointer to preview a radius point, press Escape, then place both anchors
- **THEN** Escape creates no object or history step, and the completed drawing creates one circle set without changing the chart view

#### Scenario: Edit and persist Fibonacci Circles
- **WHEN** drag the circle set or either anchor, then undo/redo or save/load a layout
- **THEN** circles and labels recalculate from both anchors and follow existing drawing history and layout behavior

### Requirement: Fibonacci Spiral geometry
The drawing toolbar and Quick Search SHALL provide Fibonacci Spiral. Two UTC/raw-price anchors SHALL define a center and an initial radius/orientation. The tool SHALL draw a clockwise logarithmic spiral for four full turns from the radius-reference point; the radius SHALL grow by the golden ratio for each quarter-turn. Geometry SHALL be projected through the active chart scales and clipped to the plot.

#### Scenario: Draw a growing Fibonacci Spiral
- **WHEN** place two distinct anchors
- **THEN** a clockwise spiral starts at the second anchor, wraps around the first-anchor center, and expands so each quarter-turn radius is about 1.618 times the previous quarter-turn

#### Scenario: Follow chart transforms
- **WHEN** pan, zoom, change interval or change price-scale mode
- **THEN** the spiral recalculates from the unchanged UTC/raw-price anchors and remains clipped to the price plot

#### Scenario: Reject coincident or invalid log anchors
- **WHEN** both anchors map to the same chart point or either log-scale anchor has a non-positive price
- **THEN** no Fibonacci Spiral object or history step is created

### Requirement: Fibonacci Spiral preview and lifecycle
Fibonacci Spiral SHALL store two UTC/raw-price anchors. After the first anchor, preview geometry SHALL follow the pointer; the second anchor SHALL commit the spiral. Escape SHALL cancel an incomplete preview. Users SHALL be able to move the spiral or edit either anchor; its curve SHALL recalculate and follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Preview, cancel and commit Fibonacci Spiral
- **WHEN** place a center, move the pointer to preview the radius/orientation point, press Escape, then place both anchors
- **THEN** Escape creates no object or history step, and the completed drawing creates one spiral without changing the chart view

#### Scenario: Edit and persist Fibonacci Spiral
- **WHEN** drag the spiral body or either anchor, then undo/redo or save/load a layout
- **THEN** the curve recalculates from both anchors and follows existing drawing history and layout behavior

### Requirement: Fibonacci Wedge geometry
The drawing toolbar and Quick Search SHALL provide Fibonacci Wedge. Two UTC/raw-price anchors SHALL define an origin and trend direction. The tool SHALL project forward semicircular arcs at ratios 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236 and 4.618 of the anchor distance. Each arc SHALL span 45 degrees on either side of the trend direction. It SHALL draw straight boundaries along those angles and a translucent fill between the outer wedge boundaries.

#### Scenario: Project the default wedge levels
- **WHEN** place two distinct anchors
- **THEN** eleven forward arc levels fan out from the origin, the 1.0 level reaches the second anchor, and two trend boundaries frame a filled wedge

#### Scenario: Follow the active chart scale
- **WHEN** pan, zoom or change the price-scale mode
- **THEN** the wedge recalculates from unchanged UTC/raw-price anchors and remains clipped to the price plot

#### Scenario: Reject coincident or invalid log anchors
- **WHEN** both anchors map to the same chart point or either log-scale anchor has a non-positive price
- **THEN** no Fibonacci Wedge object or history step is created

### Requirement: Fibonacci Wedge preview and lifecycle
Fibonacci Wedge SHALL store two UTC/raw-price anchors. After the first anchor, preview geometry SHALL follow the pointer; the second anchor SHALL commit the wedge. Escape SHALL cancel an incomplete preview. Users SHALL be able to move the wedge or edit either anchor; its arcs, boundaries and fill SHALL recalculate and follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Preview, cancel and commit Fibonacci Wedge
- **WHEN** place an origin, move the pointer to preview the trend endpoint, press Escape, then place both anchors
- **THEN** Escape creates no object or history step, and the completed drawing creates one wedge without changing the chart view

#### Scenario: Edit and persist Fibonacci Wedge
- **WHEN** drag the wedge body or either anchor, then undo/redo or save/load a layout
- **THEN** its arcs, boundaries and fill recalculate from both anchors and follow existing drawing history and layout behavior

### Requirement: Gann Fan angle projection
The drawing toolbar and Quick Search SHALL provide Gann Fan. Two UTC/raw-price anchors SHALL define an origin and a later calibration point; the second point SHALL define the 1x1 slope in source-bar-index space. The tool SHALL project rays at 1x8, 1x4, 1x3, 1x2, 1x1, 2x1, 3x1, 4x1 and 8x1 through the visible right plot edge, with ratio and target-price labels. Log mode SHALL calculate slopes in log-price space.

#### Scenario: Calibrate the 1x1 ray
- **WHEN** place the second anchor at a later source-bar index and a different transformed price
- **THEN** the 1x1 ray passes through that anchor and each other ray starts at the origin with its configured slope multiple

#### Scenario: Project rising and falling fans
- **WHEN** the calibration price is above or below the origin on the active scale
- **THEN** the rays project in the corresponding direction, with larger ratios producing steeper slopes

#### Scenario: Respect the active price scale
- **WHEN** create or view a Gann Fan in linear, percentage, indexed or logarithmic mode
- **THEN** linear modes use raw-price distance and log mode uses log-price distance; invalid non-positive log anchors or non-finite projected prices do not render

#### Scenario: Reject degenerate calibration
- **WHEN** the second anchor maps to the origin's bar index, is not later, or has no finite non-zero transformed price difference
- **THEN** no Gann Fan object or history step is created

### Requirement: Gann Fan preview and lifecycle
Gann Fan SHALL store two UTC/raw-price anchors. After the first anchor, the preview SHALL follow the pointer; the second anchor SHALL commit the fan. Escape SHALL cancel an incomplete preview. Users SHALL be able to move the fan or edit either anchor; the rays and labels SHALL recalculate and follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Preview, cancel and commit a Gann Fan
- **WHEN** place the origin, move the pointer to preview the calibration point, press Escape, and then place both anchors
- **THEN** Escape creates no object or history step, and the completed tool creates one fan without changing the view

#### Scenario: Edit and persist Gann Fan anchors
- **WHEN** drag the fan body or either anchor, then undo/redo or save/load the layout
- **THEN** all rays and labels recalculate from both anchors and preserve the existing drawing history and layout behavior

### Requirement: Fibonacci Channel drawing
The drawing toolbar and Quick Search SHALL provide Fibonacci Channel. Three UTC/raw-price anchors SHALL define a baseline and a signed offset: the first two anchors SHALL have distinct increasing times, and the third SHALL define the offset from the baseline at its time. The tool SHALL draw parallel projected levels at ratios 0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618 and 2.618 from the baseline through the visible right plot edge, with ratio and target-price labels. In log mode, baseline and offset calculations SHALL use log-price space.

#### Scenario: Preview and commit a Fibonacci Channel
- **WHEN** select Fibonacci Channel, place two baseline anchors and then an offset anchor
- **THEN** previews follow each stage and the third anchor commits one channel with all configured levels and labels

#### Scenario: Project levels through the offset anchor
- **WHEN** the third anchor is a finite non-zero offset from the baseline
- **THEN** ratio 0 follows the baseline and ratio 1 passes through the third anchor time and price; higher ratios extend proportionally in the same direction

#### Scenario: Reject a degenerate channel
- **WHEN** the baseline anchors share a time, a required anchor is invalid, or the offset is zero
- **THEN** no channel object is committed and no history step is added

#### Scenario: Respect linear and logarithmic price modes
- **WHEN** create or view a Fibonacci Channel in a linear, percentage, indexed or logarithmic price mode
- **THEN** each level stays parallel in the active transformed price space; invalid non-positive log levels are omitted

#### Scenario: Cancel an incomplete channel
- **WHEN** place fewer than three anchors and press Escape
- **THEN** preview and handles are cleared and no channel object or history step is created

#### Scenario: Move or edit channel anchors
- **WHEN** drag the channel body or any of its three handles
- **THEN** the body move translates all anchors and a handle move updates its corresponding anchor and recalculates all levels

#### Scenario: Persist and clear a channel
- **WHEN** undo/redo, save/load a layout, or change symbol/data source
- **THEN** history and layouts preserve all three anchors and channel state, and symbol/source changes clear the drawing with other chart-local drawings

### Requirement: Fibonacci Time Zones drawing
The drawing toolbar and Quick Search SHALL provide Fibonacci Time Zones. Two UTC/time-price anchors SHALL define a start bar index and a signed bar-index interval; anchor prices SHALL position the handles but SHALL NOT affect zone positions. The tool SHALL project labeled vertical guides at Fibonacci indices 0, 1, 2, 3, 5, 8, 13, 21, 34, 55 and 89 from the start, following the interval direction.

#### Scenario: Create time zones from bar distance
- **WHEN** place two anchors on distinct source-bar positions
- **THEN** vertical guides appear at the specified Fibonacci multiples of their bar-index distance, including the first anchor at ratio 0 and the second anchor at ratio 1

#### Scenario: Project beyond loaded bars
- **WHEN** a Fibonacci zone index lies beyond the latest loaded bar
- **THEN** the guide follows the chart's bar spacing into the right-side blank area when visible and is clipped at the plot edge

#### Scenario: Timeframe and display-timezone changes
- **WHEN** the chart interval or display timezone changes
- **THEN** anchor UTC times remain fixed and zone indices recalculate from their positions in the current source-bar sequence; timezone formatting does not shift zones

#### Scenario: Coincident anchor positions
- **WHEN** both anchors map to the same source-bar index
- **THEN** only the zone-0 guide is drawn once; no overlapping duplicate zones are emitted

#### Scenario: Preview, edit and persist
- **WHEN** place the first anchor, move the pointer, commit the second anchor, then edit or save/load the drawing
- **THEN** the preview follows time-position geometry, Escape cancels without history, and committed zones update and follow standard drawing selection, undo/redo and layout behavior

### Requirement: Ellipse drawing
Geometric shapes SHALL provide an Ellipse tool. Dragging between opposite corners SHALL create an unfilled ellipse whose bounding box follows those two UTC time/raw-price anchors. A press/release without a drag SHALL NOT create an ellipse. Ellipses SHALL preserve their raw-price anchors through viewport, interval and price-scale changes.

#### Scenario: Preview and create an ellipse
- **WHEN** select Ellipse and drag between opposite corners in the price plot
- **THEN** the preview follows the pointer and release creates the corresponding ellipse without changing the view

#### Scenario: Cancel a click without dragging
- **WHEN** select Ellipse and press/release at one point
- **THEN** no ellipse is created and no drawing history step is added

#### Scenario: Select and edit an ellipse
- **WHEN** select an ellipse by its interior or outline and drag its body or an opposite-corner handle
- **THEN** the body move translates both anchors and a handle move changes only its corresponding anchor

#### Scenario: Ellipse drawing lifecycle
- **WHEN** hide, lock, delete, undo/redo, save/load a layout, or change symbol/data source
- **THEN** the ellipse follows the existing drawing-object state, history, layout and chart-lifecycle behavior

### Requirement: Parallel Channel drawing
Geometric shapes SHALL provide a Parallel Channel tool. The first two UTC/raw-price anchors SHALL define the baseline, and a third anchor SHALL define the perpendicular offset. The drawing SHALL render two parallel boundaries, a translucent band and a center line. All three anchors SHALL remain editable and the channel SHALL preserve them through viewport and price-scale changes.

#### Scenario: Create a Parallel Channel
- **WHEN** select Parallel Channel and place two baseline points followed by an offset point
- **THEN** preview updates for each point and the completed drawing shows parallel boundaries around the baseline without changing the chart view

#### Scenario: Adjust channel width
- **WHEN** select a Parallel Channel and drag its third anchor
- **THEN** both boundaries move symmetrically around the unchanged baseline according to the new perpendicular offset

#### Scenario: Move or edit channel geometry
- **WHEN** drag the channel body or either baseline anchor
- **THEN** the body move translates all three anchors and a baseline endpoint edit updates the line direction while preserving the offset point's relative anchor

#### Scenario: Cancel incomplete channel
- **WHEN** press Escape before placing the third anchor
- **THEN** no channel is committed and no drawing history step is added

#### Scenario: Parallel Channel lifecycle
- **WHEN** lock/hide/delete, undo/redo, save/load a layout or change symbol/data source
- **THEN** the channel follows existing drawing-object state, history, layout and cleanup behavior

### Requirement: Gann Box price and time grid
Geometric shapes and Quick Search SHALL provide Gann Box. Two UTC/raw-price anchors SHALL define opposite box corners. The box SHALL draw horizontal price levels and vertical source-bar time levels at ratios 0, 1/8, 1/4, 3/8, 1/2, 5/8, 3/4, 7/8 and 1, with ratio labels and target prices on price levels. Linear price modes SHALL interpolate raw price; log mode SHALL interpolate log price.

#### Scenario: Draw eight equal partitions
- **WHEN** create a Gann Box with two anchors on different source-bar indices and different prices
- **THEN** its boundary plus seven internal levels divide both time and price ranges into eight equal sections

#### Scenario: Respect active price and time scales
- **WHEN** view the box in linear, percentage, indexed or logarithmic price mode or another chart interval
- **THEN** price levels follow the active price transform and time levels follow the anchors' fractional source-bar index distance

#### Scenario: Preserve ratio direction for reverse corners
- **WHEN** the second corner is earlier or lower than the first
- **THEN** the rectangle is normalized for display while level ratios still progress from the first anchor toward the second

#### Scenario: Reject a degenerate box
- **WHEN** both anchors map to the same source-bar index, have the same transformed price, contain invalid values, or use non-positive prices in log mode
- **THEN** no Gann Box object or history step is created

### Requirement: Gann Box preview and lifecycle
Gann Box SHALL store two UTC/raw-price anchors. After the first click, its preview SHALL follow the pointer; the second click SHALL commit the box. Escape SHALL cancel an incomplete preview. Users SHALL be able to move the box or edit either corner; its grid and labels SHALL recalculate and follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Preview, cancel and commit a Gann Box
- **WHEN** place one corner, move the pointer, press Escape, and then place both corners
- **THEN** preview follows the pointer, Escape creates no object or history step, and the completed box commits without changing the chart view

#### Scenario: Edit and persist Gann Box corners
- **WHEN** drag the box body or either corner, then undo/redo or save/load the layout
- **THEN** the box translates or updates the moved corner and its grid, while history and layout preserve both anchors

### Requirement: Triangle pattern drawing
Patterns SHALL provide Triangle and Head and Shoulders tools. Triangle SHALL use exactly three UTC/raw-price anchors, preview as points are placed and render a closed outline after the third point. Head and Shoulders SHALL use exactly five anchors in left shoulder, left neckline, head, right neckline and right shoulder order; its open outline connects the pivots and a dashed neckline connects the two neckline anchors. Both drawings SHALL support anchor editing, whole-object movement, lock, hide, delete, history and layout persistence according to the drawing lifecycle.

#### Scenario: 放置 Triangle pattern
- **WHEN** 选择 Triangle pattern 并在价格绘图区依次点击三个位置
- **THEN** 每次点击后显示预览，第三次点击后创建闭合三角形对象

#### Scenario: 选择并编辑三角形
- **WHEN** 选择 Triangle pattern 对象并拖动一个锚点或对象主体
- **THEN** 对应锚点或全部锚点移动，轮廓随几何位置更新

#### Scenario: 三角形对象生命周期
- **WHEN** 锁定、隐藏、删除、撤销/重做或保存/加载含三角形的布局
- **THEN** 对象遵循绘图生命周期规则，布局保留三个锚点

#### Scenario: 放置 Head and Shoulders
- **WHEN** 选择 Head and Shoulders 并依次点击左肩、左颈线、头部、右颈线和右肩
- **THEN** 每次点击后显示预览，前四次点击不提交，第五次创建包含五个 UTC/raw-price 锚点的对象

#### Scenario: Head and Shoulders outline and neckline
- **WHEN** 已创建 Head and Shoulders 对象
- **THEN** 依次连接五个支点绘制开放轮廓，并以虚线连接第二与第四锚点作为颈线

#### Scenario: Head and Shoulders editing
- **WHEN** 选择 Head and Shoulders 对象并拖动一个支点或对象主体
- **THEN** 对应锚点或全部锚点移动，轮廓和颈线随几何位置更新

#### Scenario: Head and Shoulders lifecycle
- **WHEN** 锁定、隐藏、删除、撤销/重做或保存/加载含 Head and Shoulders 的布局
- **THEN** 对象遵循绘图生命周期规则，布局精确保留五个锚点

### Requirement: Double Top/Bottom pattern drawing
Patterns SHALL provide Double Top/Bottom through the Patterns menu and Quick Search. Three chronological UTC/raw-price anchors SHALL define the first extremum, neckline and second extremum. Both extrema above the neckline SHALL classify a Double Top; both below SHALL classify a Double Bottom. The drawing SHALL show the three-point outline, a dashed horizontal neckline ray to the visible right plot edge and the inferred label.

#### Scenario: Create a Double Top
- **WHEN** place two later-in-time extrema above the middle neckline anchor
- **THEN** the completed drawing is labeled Double Top and displays the outline and right-extending neckline ray

#### Scenario: Create a Double Bottom
- **WHEN** place two later-in-time extrema below the middle neckline anchor
- **THEN** the completed drawing is labeled Double Bottom and displays the outline and right-extending neckline ray

#### Scenario: Reject an invalid anchor sequence
- **WHEN** place anchors out of chronological order, with an extremum on the opposite side of the neckline, or with equal extremum and neckline prices
- **THEN** no object or history step is committed and the pattern tool remains active

#### Scenario: Edit a pattern into an unclassified outline
- **WHEN** edit a committed pattern so its extrema no longer lie on the same side of the neckline
- **THEN** the three-anchor object remains editable and persistable, but its inferred label and neckline ray are hidden until the anchors define a valid top or bottom again

#### Scenario: Preview, edit and persist
- **WHEN** place fewer than three anchors, move a valid completed pattern's anchor or body, then undo/redo or save/load a layout
- **THEN** preview follows the anchors, the pattern and neckline recalculate after edits, and history and layout preserve the three anchors

### Requirement: Elliott Impulse Wave drawing
Patterns SHALL provide Elliott Impulse Wave through the Patterns menu and Quick Search. Six chronologically ordered UTC/raw-price anchors SHALL represent waves 0–5. The drawing SHALL connect consecutive anchors with an open polyline and label each anchor with its wave number. All six anchors SHALL be editable and persist through history and layouts.

#### Scenario: Create a six-point impulse wave
- **WHEN** place six anchors in strictly increasing time order
- **THEN** the sixth anchor commits one drawing with a connected 0–5 outline and a matching number label at each pivot

#### Scenario: Preview and cancel wave placement
- **WHEN** place fewer than six anchors, move the pointer, and press Escape
- **THEN** the preview connects and labels the placed points and follows the pointer; Escape creates no object or history step

#### Scenario: Reject anchors out of time order
- **WHEN** place an anchor whose UTC time is not later than the preceding anchor
- **THEN** no wave is committed and no history step is added; the Elliott Impulse Wave tool remains active

#### Scenario: Edit and persist wave anchors
- **WHEN** move an individual anchor or the wave body, then undo/redo or save/load a layout
- **THEN** the connected outline and labels recalculate and all six anchors follow existing drawing history and layout behavior

### Requirement: Elliott Correction Wave drawing
Patterns SHALL provide Elliott Correction Wave through the Patterns menu and Quick Search. Four chronologically ordered UTC/raw-price anchors SHALL represent the correction origin and waves A, B and C. The drawing SHALL connect consecutive anchors with an open polyline and label them `0`, `A`, `B` and `C`. All four anchors SHALL be editable and persist through history and layouts.

#### Scenario: Create a correction wave
- **WHEN** place four anchors in strictly increasing time order
- **THEN** the fourth anchor commits one drawing with a connected 0–A–B–C outline and a matching label at each pivot

#### Scenario: Preview and cancel correction placement
- **WHEN** place fewer than four anchors, move the pointer, and press Escape
- **THEN** the preview connects and labels placed points and follows the pointer; Escape creates no object or history step

#### Scenario: Reject correction anchors out of time order
- **WHEN** place an anchor whose UTC time is not later than the preceding anchor
- **THEN** no correction wave is committed and no history step is added; the tool remains active

#### Scenario: Edit and persist correction anchors
- **WHEN** move an individual anchor or the correction body, then undo/redo or save/load a layout
- **THEN** the connected outline and labels recalculate and all four anchors follow existing drawing history and layout behavior

### Requirement: Text annotation 创建与编辑
Annotation tools 菜单 SHALL 提供 Text 工具。Text 模式下在价格绘图区点击 SHALL 打开可访问的纯文本编辑器；保存非空文字 SHALL 创建一个由单个 UTC 时间和原始价格锚点确定的文字注释。取消或空文字 SHALL 不创建对象并返回 Cursor。文字内容 SHALL 保留换行；不支持富文本或 HTML。

#### Scenario: 创建文字注释
- **WHEN** 选择 Text，在主窗格点击一个时间/价格位置，输入文字并保存
- **THEN** 文字框显示在该锚点，加入绘图对象和撤销历史，且不改变当前时间/价格视野

#### Scenario: 取消或空文字
- **WHEN** 编辑器为空时尝试保存，或在输入后取消
- **THEN** 不创建文字对象，图表状态不变且恢复 Cursor

#### Scenario: 拖动放置与编辑文字
- **WHEN** 选择文字注释并拖动主体，或在 Object tree 选择 Edit text 并保存新内容
- **THEN** 主体拖动只移动 UTC 时间/价格锚点；文字编辑只改变内容而保留锚点

#### Scenario: 锁定、隐藏和移除文字注释
- **WHEN** 对文字注释执行对象树锁定、隐藏或删除
- **THEN** 注释遵守现有绘图对象状态规则并与 Object tree 同步

#### Scenario: 文字注释布局与历史
- **WHEN** 保存/加载布局或对文字注释执行 Undo/Redo
- **THEN** 布局恢复文字内容、锚点和对象状态；Undo/Redo 恢复对应的创建或编辑；模板内容不写入行情数据

#### Scenario: 文字注释随品种生命周期清理
- **WHEN** 切换品种或数据源
- **THEN** 当前图表实例的文字注释按既有绘图生命周期清除

### Requirement: Callout annotation placement
Annotation tools and Quick Search SHALL provide Callout. Two UTC/raw-price anchors SHALL define a pointer target and the text box's upper-left position. After the second anchor, a plain-text editor SHALL open; saving non-empty text SHALL create a callout with a connector from the target to the nearest text-box edge. Cancelling or saving empty text SHALL create no object.

#### Scenario: Select and place a Callout
- **WHEN** select Callout and place a target point followed by a text-box point
- **THEN** the text editor opens and saving non-empty text creates a connected callout without changing the chart view

#### Scenario: Cancel or save empty Callout text
- **WHEN** close the editor or leave its text empty
- **THEN** no Callout object or history step is created and the chart returns to Cursor

#### Scenario: Keep the text box separate from its target
- **WHEN** place the second anchor away from the first
- **THEN** the text box stays at the second anchor and a connector visibly joins it to the first anchor

### Requirement: Callout editing and lifecycle
A committed Callout SHALL expose text editing from Object Tree and allow movement of the whole object or editing of either anchor. It SHALL follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit Callout text and anchors
- **WHEN** edit text in Object Tree or drag the Callout body or either anchor
- **THEN** the text, box position and connector update while the other anchor remains unchanged

#### Scenario: Persist and clear Callout
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** the Callout preserves both anchors and text through history/layout and is cleared with chart-local drawings on source changes

### Requirement: Brush freehand path
Annotation tools SHALL provide Brush through the drawing toolbar and Quick Search. Pressing on the price plot SHALL begin one freehand path; pointer movement while pressed SHALL append time/raw-price points, and releasing SHALL commit a single path. The path SHALL render as a continuous stroke using the active price scale and SHALL be clipped to the price plot.

#### Scenario: Select Brush
- **WHEN** open Annotation tools and choose Brush
- **THEN** the menu closes and Brush becomes the active drawing tool

#### Scenario: Draw a freehand Brush path
- **WHEN** press, move across several chart locations and release
- **THEN** one continuous Brush path follows the sampled time/raw-price positions

#### Scenario: Ignore a click or tiny stroke
- **WHEN** press and release without moving at least 8 CSS pixels
- **THEN** no Brush object or history step is created

#### Scenario: Follow viewport and scale changes
- **WHEN** pan, zoom, change interval or change price-scale mode
- **THEN** the Brush path remains attached to its stored UTC/raw-price points and clipped to the price plot

### Requirement: Brush preview and lifecycle
While a Brush pointer is pressed, the chart SHALL preview the current sampled path. Escape or pointer cancellation SHALL discard an unfinished path without creating history. Brush SHALL be selectable and movable as one object, and SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior. After commit, the chart SHALL return to Cursor unless Stay in drawing mode is enabled.

#### Scenario: Preview and cancel a Brush stroke
- **WHEN** press and move the pointer, then press Escape or cancel the pointer gesture before release
- **THEN** the preview disappears and no Brush object or history step remains

#### Scenario: Edit and persist a Brush path
- **WHEN** drag a committed Brush body, then undo/redo or save/load the layout
- **THEN** all path points move together and history/layout preserve the path and drawing style

#### Scenario: Return to Cursor after committing Brush
- **WHEN** release a valid Brush stroke with Stay in drawing mode disabled, then enable Stay in drawing mode and release another stroke
- **THEN** the first commit selects Cursor while the second keeps Brush active

### Requirement: Highlighter translucent freehand path
Annotation tools SHALL provide Highlighter through the drawing toolbar and Quick Search. Pressing on the price plot SHALL begin one freehand path; pointer movement while pressed SHALL append UTC/raw-price points at the same sampling interval as Brush, and release SHALL commit one path when total movement reaches 8 CSS pixels. Highlighter SHALL render as a wide 8 CSS-pixel stroke at 35% opacity using the current drawing color and SHALL clip to the price plot.

#### Scenario: Select Highlighter
- **WHEN** open Annotation tools and choose Highlighter
- **THEN** the menu closes and Highlighter becomes the active drawing tool

#### Scenario: Draw a translucent highlight
- **WHEN** press, move across several chart locations and release
- **THEN** one wide translucent stroke follows the sampled time/raw-price positions while chart data remains visible beneath it

#### Scenario: Ignore a click or tiny stroke
- **WHEN** press and release without moving at least 8 CSS pixels
- **THEN** no Highlighter object or history step is created

#### Scenario: Follow viewport and scale changes
- **WHEN** pan, zoom, change interval or change price-scale mode
- **THEN** the Highlighter remains attached to stored UTC/raw-price points and clipped to the price plot

### Requirement: Highlighter preview and lifecycle
While a Highlighter pointer is pressed, the chart SHALL preview its translucent path. Escape or pointer cancellation SHALL discard an unfinished path without creating history. A committed Highlighter SHALL be selectable and movable as one object, and SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior. After commit, the chart SHALL return to Cursor unless Stay in drawing mode is enabled.

#### Scenario: Preview and cancel a Highlighter stroke
- **WHEN** press and move the pointer, then press Escape or cancel before release
- **THEN** the preview disappears and no Highlighter object or history step remains

#### Scenario: Edit and persist a Highlighter path
- **WHEN** drag a committed Highlighter body, then undo/redo or save/load the layout
- **THEN** all sampled points move together and history/layout preserve the path and style

#### Scenario: Return to Cursor after committing Highlighter
- **WHEN** release a valid Highlighter stroke with Stay in drawing mode disabled, then enable Stay in drawing mode and release another stroke
- **THEN** the first commit selects Cursor while the second keeps Highlighter active

### Requirement: Polyline placement and completion
Line drawing tools and Quick Search SHALL provide Polyline, distinct from freehand Brush. A Polyline SHALL be an open path of at least two distinct UTC/raw-price vertices. Each click SHALL add a vertex, and preview SHALL extend from the last confirmed vertex to the pointer.

#### Scenario: Add vertices and preview a Polyline
- **WHEN** select Polyline, place successive vertices and move the pointer
- **THEN** confirmed segments remain connected and the next segment follows the pointer

### Requirement: Polyline completion
Double-click, touch double-tap or Enter SHALL finish an open Polyline without duplicating its final vertex. Escape SHALL cancel an unfinished path. Attempting to finish with fewer than two distinct vertices SHALL create no object or history step. Completion SHALL not change the chart view and SHALL return Cursor unless Stay in drawing mode is enabled.

#### Scenario: Finish a Polyline
- **WHEN** double-click, touch double-tap or press Enter after placing at least two distinct vertices
- **THEN** one open Polyline is committed with no duplicate final vertex

#### Scenario: Cancel or finish without enough vertices
- **WHEN** press Escape, or try to finish with fewer than two distinct vertices
- **THEN** no Polyline object or history step is created

### Requirement: Polyline editing and lifecycle
A committed Polyline SHALL allow editing each vertex independently and moving the whole path. Its segments SHALL stay connected through edits. Polyline SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit a Polyline vertex or body
- **WHEN** drag a vertex handle or the path body
- **THEN** the chosen vertex or all vertices move while the path stays connected

#### Scenario: Persist and clear a Polyline
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** the ordered vertices persist through history/layout and the path is cleared with chart-local drawings on source changes

### Requirement: Price Label placement and formatting
Annotation tools and Quick Search SHALL provide Price Label. A single click on the price plot SHALL create one drawing at that UTC/raw-price anchor without opening a text editor or changing the chart view. The drawing SHALL show the anchor's value using the same active-scale and effective-precision formatting as the primary price-axis labels in a compact box linked to a point marker at the exact anchor.

#### Scenario: Place a Price Label
- **WHEN** select Price Label and click a chart point
- **THEN** a persistent boxed value and point marker linked to the selected UTC/raw-price appear without changing the view

#### Scenario: Follow price formatting changes
- **WHEN** change the primary price-scale mode or effective price precision
- **THEN** the label value updates using the same formatting as the primary price axis while its raw anchor remains unchanged

### Requirement: Price Label editing and lifecycle
A committed Price Label SHALL be selectable, movable as one object and editable at its anchor. It SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Move and edit a Price Label
- **WHEN** drag the label body or its anchor
- **THEN** the label and point marker move together while preserving one editable raw-price/time anchor

#### Scenario: Persist and clear a Price Label
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** the Price Label preserves its anchor through history/layout and is cleared with chart-local drawings on source changes

### Requirement: Price Note placement and content
Annotation tools and Quick Search SHALL provide Price Note. Two UTC/raw-price anchors SHALL define the exact price point and the upper-left position of a separate label box. After the second point, a plain-text editor SHALL open. Saving any note, including an empty note, SHALL create a Price Note whose box always shows the formatted anchor price and then any custom note text; Cancel SHALL create no object.

#### Scenario: Place a Price Note with an explanation
- **WHEN** select Price Note, place a price point and a separate label-box point, enter a note and save
- **THEN** the label shows the formatted price and note in a connected box without changing the chart view

#### Scenario: Save a Price Note without custom text
- **WHEN** place both points and save with the note field empty
- **THEN** a connected Price Note still appears and shows the formatted anchor price alone

#### Scenario: Cancel Price Note placement
- **WHEN** close the note editor before saving
- **THEN** no Price Note object or history step is created and the chart returns to Cursor

### Requirement: Price Note editing and lifecycle
A committed Price Note SHALL expose custom-note editing from Object Tree, including clearing the note while retaining the automatic price. Moving the whole object or editing either anchor SHALL keep the price and optional note connected. The automatic price SHALL follow primary-axis formatting changes. Price Note SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit the optional Price Note text
- **WHEN** edit the note in Object Tree or save an empty note
- **THEN** the custom note changes or clears while the formatted anchor price remains visible

#### Scenario: Persist and clear Price Note
- **WHEN** save/load a layout, undo/redo a change, change price precision/scale mode or change symbol/data source
- **THEN** the Price Note preserves both anchors and optional note through history/layout, updates price formatting and clears with chart-local drawings on source changes

### Requirement: Price range 测量绘图
Prediction and measurement tools 菜单 SHALL 提供 Price range 工具。拖动两个时间/价格锚点 SHALL 创建一个持久的半透明矩形测量对象，显示有符号价格差、百分比变化、经过的 K 线间隔数和时间跨度；视野不变。Price range SHALL 使用原始价格锚点，宽、高均达到 8 CSS 像素后才创建对象，支持选择、移动、改点、锁定/隐藏、删除、Undo/Redo 和布局保存/恢复；新测量 SHALL 替换当前 Price range 对象。

#### Scenario: 创建量程并计算统计
- **WHEN** 选择 Price range 并从某时间/价格拖动到另一点后释放
- **THEN** 图表显示锚定两个 UTC 时间/原始价格的测量矩形及其价格差、百分比、K 线间隔和时间跨度，当前视野保持不变

#### Scenario: 短拖动不创建量程
- **WHEN** 点击图表或拖动宽、高任一小于 8 CSS 像素后释放
- **THEN** 不创建 Price range 对象且视野不变

#### Scenario: 移动并修改量程
- **WHEN** 选择 Price range 对象并拖动主体或端点
- **THEN** 主体移动两个锚点，端点仅修改对应锚点，统计标签按新锚点重算

#### Scenario: 替换、撤销与重做
- **WHEN** 新建另一个 Price range 后执行 Undo 和 Redo
- **THEN** 新量程替换旧量程，Undo 恢复旧对象，Redo 恢复新对象

#### Scenario: 布局持久化和品种清理
- **WHEN** 保存/加载包含 Price range 的布局，随后切换品种或数据源
- **THEN** 布局恢复量程锚点及样式；切换品种或数据源后旧量程清除

#### Scenario: 与临时 Measure 的区分
- **WHEN** 保存布局或撤销/重做，图表同时曾使用 Measure 和 Price range
- **THEN** Price range 按绘图对象规则保存并进入历史；临时 Measure 不写入布局或历史

### Requirement: Date and Price Range drawing
Prediction and measurement tools SHALL provide Date and Price Range. Dragging opposite corners SHALL create a persistent rectangular time/price interval at two UTC/raw-price anchors. The drawing SHALL display the absolute start/end dates, lower/upper prices, elapsed bar count and absolute price span. A press/release without a drag SHALL NOT create an object, and view state SHALL remain unchanged.

#### Scenario: Create and measure an absolute range
- **WHEN** select Date and Price Range and drag between opposite corners
- **THEN** a persistent interval box displays its date bounds, price bounds, bars crossed and absolute price span

#### Scenario: Cancel a click without dragging
- **WHEN** press/release at one point without a drag
- **THEN** no Date and Price Range object or history step is created

#### Scenario: Edit and preserve the range
- **WHEN** select the range and drag its body or either corner handle
- **THEN** the corresponding time/price anchors update and all absolute labels recalculate

#### Scenario: Distinguish from Price range and temporary Measure
- **WHEN** create Date and Price Range, Price range and temporary Measure
- **THEN** Date and Price Range reports absolute bounds; Price range retains signed movement metrics; temporary Measure remains transient and excluded from layout/history

#### Scenario: Date and Price Range lifecycle
- **WHEN** lock/hide/delete, undo/redo, save/load a layout or change symbol/data source
- **THEN** the range follows existing drawing-object state, history, layout and cleanup behavior

### Requirement: Anchored VWAP drawing
Prediction and measurement tools SHALL provide Anchored VWAP. Clicking the price plot SHALL snap its UTC anchor to the nearest bar and create one persistent drawing without changing the view. The drawing SHALL render a volume-weighted price curve from the anchor bar through the latest loaded bar and a latest-value label. Its anchor handle SHALL sit at the snapped bar's close; the close is not part of the calculation.

#### Scenario: Create an Anchored VWAP
- **WHEN** select Anchored VWAP and click a point near a visible bar
- **THEN** one drawing starts at the nearest bar, follows the cumulative VWAP through the latest bar, displays the latest value and leaves the view unchanged

#### Scenario: Move the anchor
- **WHEN** select Anchored VWAP and drag its anchor to another bar
- **THEN** the anchor snaps to that bar and the curve and latest-value label recalculate from it

### Requirement: Anchored VWAP calculation
For each bar at or after the anchor, the VWAP SHALL use typical price `(high + low + close) / 3` weighted by that bar's volume. Bars with invalid OHLC values or non-positive/non-finite volume SHALL NOT affect cumulative totals; once a valid cumulative volume exists, its value SHALL continue across skipped bars. The curve SHALL recalculate from the current chart bars when data, interval or session changes.

#### Scenario: Cumulative typical-price weighting
- **WHEN** valid bars with different volumes occur after the anchor
- **THEN** each plotted point equals cumulative typical-price times volume divided by cumulative volume

#### Scenario: Ignore invalid volume or prices
- **WHEN** a bar has non-positive volume or non-finite OHLC data
- **THEN** it contributes no weight and does not create a non-finite VWAP point

### Requirement: Anchored VWAP lifecycle
Anchored VWAP SHALL follow drawing-object selection, movement, lock/hide/delete, Undo/Redo, layout save/load and symbol/data-source cleanup behavior.

#### Scenario: Preserve Anchored VWAP state
- **WHEN** save/load a layout, undo/redo or change symbol/data source
- **THEN** the drawing restores its anchor and style through layouts/history and is cleared with other drawings on symbol/data-source change

### Requirement: Long/Short Position 绘图
Prediction and measurement tools 菜单 SHALL 提供 Long position 和 Short position 工具。拖动时起点 SHALL 定义入场时间/价格，终点时间定义区域宽度，终点价格定义止损。Long position 的止损 SHALL 低于入场价，Short position 的止损 SHALL 高于入场价；无效方向或任一维度小于 8 CSS 像素时 SHALL 不创建对象。止盈价 SHALL 按固定 2:1 风险收益比从入场价推导。

#### Scenario: 创建多头仓位
- **WHEN** 选择 Long position 并从入场价拖至更低止损价后释放
- **THEN** 创建入场锚定的止损区和 2R 止盈区，显示有效的 Long position 对象且不改变视野

#### Scenario: 创建空头仓位
- **WHEN** 选择 Short position 并从入场价拖至更高止损价后释放
- **THEN** 创建方向相反的止损区和 2R 止盈区，显示有效的 Short position 对象且不改变视野

#### Scenario: 无效方向或过小选区
- **WHEN** Long position 的止损不低于入场价、Short position 的止损不高于入场价，或宽/高任一小于 8 CSS 像素
- **THEN** 不创建仓位对象，当前视野与现有绘图不变

### Requirement: Fixed Range Volume Profile drawing
The Prediction and measurement tools menu SHALL provide `Fixed Range Volume Profile` as a persistent drawing. Two plot clicks SHALL define an inclusive start/end bar-time range independent of click order. The drawing SHALL display an OHLCV-estimated volume-at-price profile, up/down volume, POC and 70 percent value area for the selected bars. A single click, same-bar range or range with no valid positive volume SHALL not create a drawing.

#### Scenario: Create a fixed profile
- **WHEN** the user selects Fixed Range Volume Profile and clicks two different bars
- **THEN** a profile is created from all raw primary bars between those bar times inclusive without changing the viewport

#### Scenario: Reject incomplete or empty ranges
- **WHEN** the user clicks only once, clicks one bar twice or selects bars with no valid positive volume
- **THEN** no profile drawing is committed

### Requirement: Recalculate fixed profile from its time range
Fixed Range Volume Profile SHALL use raw primary OHLCV regardless of transformed candle style and SHALL remain horizontally anchored to its selected time range. Its rows SHALL use the current chart price mapping. Data, interval or session changes SHALL recalculate bins from overlapping raw bars without changing the viewport; if no bars overlap, the drawing SHALL remain saved without invalid profile geometry.

#### Scenario: Recalculate after chart data changes
- **WHEN** bars, interval or session changes while the drawing remains
- **THEN** profile bins are recalculated from raw bars in the fixed inclusive time range and the viewport is unchanged

#### Scenario: Preserve a range outside loaded history
- **WHEN** the fixed range has no currently loaded overlapping bars
- **THEN** the drawing remains saved without rendering invalid bins or changing chart scales

### Requirement: Fixed profile drawing lifecycle
Fixed Range Volume Profile SHALL follow drawing selection, movement, endpoint editing, lock/hide, delete, Undo/Redo, Object Tree and chart-layout save/load behavior. Editing either endpoint SHALL update the selected bar range and recalculate the profile. Symbol or data-source changes SHALL clear the drawing with other chart-local drawings.

#### Scenario: Edit and restore a fixed profile
- **WHEN** the user moves or edits an endpoint, undoes/redoes the change or saves and reloads a layout
- **THEN** the fixed range, drawing state and recalculated profile are preserved according to the drawing history/layout operation

#### Scenario: Clear on symbol or source change
- **WHEN** the chart changes symbol or data source
- **THEN** the fixed profile drawing is removed with other chart-local drawings

### Requirement: Long/Short Position 风险收益统计
仓位对象 SHALL 显示止损距离与目标距离的价格值和百分比，以及 2:1 风险收益比；标签 SHALL 根据方向区分风险区和收益区。统计 SHALL 由原始价格锚点计算，不得伪装成账户金额或实际盈亏。

#### Scenario: 风险收益标签
- **WHEN** 创建止损距离为入场价 1% 的有效仓位
- **THEN** 标签显示 1% 风险、2% 目标和 2:1 风险收益比

#### Scenario: 移动或修改仓位
- **WHEN** 选择仓位并拖动主体或入场/止损锚点
- **THEN** 对应锚点更新，目标和统计重新按 2:1 规则计算

#### Scenario: 持久化与历史
- **WHEN** 保存/加载仓位或执行 Undo/Redo、锁定、隐藏、删除
- **THEN** 仓位方向、锚点和对象状态遵守现有绘图生命周期；Undo/Redo 恢复对象变化，数据源或品种切换时清除仓位

### Requirement: Icons 图标标记
Icons 菜单 SHALL 提供 Star、Flag、Circle、Arrow 四种原生图标标记。选择标记类型并在价格绘图区点击 SHALL 创建一个以单个 UTC 时间和原始价格为锚点的绘图对象，且不改变当前视野。未启用 Stay in drawing mode 时放置后 SHALL 返回 Cursor；启用时 SHALL 保持当前标记工具。标记 SHALL 遵循现有绘图对象的坐标、选择、锁定/隐藏、历史、布局和品种生命周期规则。

#### Scenario: Icons 菜单和激活态
- **WHEN** 打开 Icons 菜单并选择 Star
- **THEN** 菜单列出 Star、Flag、Circle、Arrow，Star 工具显示为激活状态

#### Scenario: 放置和重复标记
- **WHEN** 选择 Flag 并点击价格绘图区
- **THEN** 在该 UTC 时间和原始价格显示 Flag；Stay in drawing mode 关闭时返回 Cursor，开启时继续可点击放置 Flag

#### Scenario: 选择移动和历史
- **WHEN** 选择 Circle 标记并拖动主体，随后执行 Undo 和 Redo
- **THEN** 标记只沿时间/价格锚点移动，Undo/Redo 恢复移动前后位置

#### Scenario: 布局和图表生命周期
- **WHEN** 保存/加载含 Arrow 标记的布局，随后切换品种或数据源
- **THEN** 布局恢复 Arrow 类型与锚点，切换品种或数据源后旧标记清除

### Requirement: 将 Stay in drawing mode 随 chart layout 保存
每个 chart layout SHALL 保存 Stay in drawing mode 的开关状态，并在加载时恢复。缺少该字段的旧布局 SHALL 恢复为关闭。加载布局 SHALL 不恢复当前激活的绘图工具；开关恢复后，用户选中工具并完成绘图时，工具 SHALL 按已恢复的开关状态决定继续激活或返回 Cursor。

#### Scenario: 恢复开启状态
- **WHEN** 保存开启 Stay in drawing mode 的布局、关闭该选项后再加载布局，并选择工具完成一次绘图
- **THEN** 开关恢复为开启，工具完成绘图后继续保持激活

#### Scenario: 恢复关闭状态
- **WHEN** 保存关闭 Stay in drawing mode 的布局、开启该选项后再加载布局，并选择工具完成一次绘图
- **THEN** 开关恢复为关闭，工具完成绘图后返回 Cursor

#### Scenario: 加载缺少该字段的旧布局
- **WHEN** 加载未包含 Stay in drawing mode 字段的旧布局
- **THEN** 该选项为关闭，绘图工具完成对象后返回 Cursor

#### Scenario: 不同布局独立保存该选项
- **WHEN** 分别保存开启和关闭该选项的两个布局并依次加载
- **THEN** 每个布局恢复各自保存的开关状态

#### Scenario: 拒绝无效的已保存值
- **WHEN** 加载 Stay in drawing mode 字段不是布尔值的布局
- **THEN** 布局被拒绝，当前图表状态保持不变

### Requirement: Bar Replay data visibility
Bar Replay SHALL start at the leftmost currently visible primary bar and hide all later primary bars while replay is active. Indicators and comparison series SHALL not expose values later than the replay cursor. Exiting replay SHALL restore the full loaded series and the viewport captured on entry. Replay SHALL be disabled when fewer than two bars are loaded.

#### Scenario: Start and exit replay
- **WHEN** the user starts Bar Replay
- **THEN** the chart shows data through the leftmost visible bar and saves the current viewport; exiting shows the full series and restores that viewport

#### Scenario: Playback end
- **WHEN** the replay cursor reaches the final loaded bar
- **THEN** playback pauses and remains in replay mode until exited

#### Scenario: Interval or symbol change
- **WHEN** the symbol or interval changes during replay
- **THEN** replay exits and the new series is shown in full

### Requirement: Bar Replay controls
While replay is active, the toolbar SHALL provide play, pause, one-bar step, exit and an accessible speed selector. The selector SHALL offer `0.25×`, `0.5×`, `1×`, `2×`, `4×` and `8×`, defaulting to `1×` and retaining its selection across replay sessions in the same chart. Playback SHALL advance one bar every `1000 / speed` milliseconds. Changing speed while playing SHALL affect the next scheduled step. Step SHALL advance exactly one bar and leave playback paused.

#### Scenario: Default speed and options
- **WHEN** replay begins
- **THEN** the speed selector shows `1×` and offers the six supported speeds

#### Scenario: Play and pause
- **WHEN** play is selected during replay at `1×`
- **THEN** the cursor advances once per second until paused or the final loaded bar is reached

#### Scenario: Change speed during playback
- **WHEN** the user changes speed from `1×` to `2×` while playback is active
- **THEN** the next step occurs after 500 milliseconds, and following steps continue at that rate

#### Scenario: Single-step
- **WHEN** the replay is paused and the user steps
- **THEN** exactly one additional bar becomes visible and replay remains paused regardless of the selected speed

#### Scenario: Pause
- **WHEN** the user pauses active playback
- **THEN** the cursor stops advancing and the replay controls remain available

### Requirement: Step through Bar Replay with arrow keys
When Bar Replay is active and the plot has keyboard focus, unmodified `ArrowLeft` and `ArrowRight` SHALL move the replay cursor by exactly one loaded bar backward or forward. Keyboard stepping SHALL pause playback first, clamp at the loaded-data boundaries without exiting Replay, and SHALL not choose a bar while Replay start selection is active.

#### Scenario: Step backward with the keyboard
- **WHEN** Bar Replay is active and the focused plot receives `ArrowLeft`
- **THEN** the replay cursor moves back exactly one loaded bar and playback is paused

#### Scenario: Step forward with the keyboard
- **WHEN** Bar Replay is active and the focused plot receives `ArrowRight`
- **THEN** the replay cursor moves forward exactly one loaded bar and playback is paused

#### Scenario: Clamp keyboard replay steps
- **WHEN** keyboard stepping reaches either end of loaded replay bars
- **THEN** the cursor remains at that end and Replay stays active

#### Scenario: Ignore arrows during replay selection
- **WHEN** Bar Replay is waiting for a start bar and the focused plot receives an arrow key
- **THEN** selection remains active and no bar is chosen

### Requirement: 选择与编辑绘图
选择模式 SHALL 允许选择可见对象、以端点手柄编辑锚点，并拖动对象主体整体移动；点击空白处取消选择。被锁定对象不可被移动或改点，隐藏对象不参与命中。选中对象以非数据颜色的手柄/轮廓区分；Delete 删除选中对象，Escape 取消预览或清除选择。

#### Scenario: 移动和改点
- **WHEN** 选择一个趋势线并拖动主体，再拖动一个端点
- **THEN** 主体移动两个锚点，端点操作只改变对应锚点

#### Scenario: 锁定与隐藏
- **WHEN** 锁定一个对象并尝试拖动，随后隐藏该对象
- **THEN** 锁定期间坐标不变；隐藏后对象不绘制且无法命中

#### Scenario: 删除选择
- **WHEN** 选中一个可见对象并按 Delete
- **THEN** 该对象删除且对象树同步移除

### Requirement: 磁吸与批量对象状态
绘图工具栏 SHALL 提供 Off、Weak Magnet 和 Strong Magnet。Off 保留指针价格；Weak SHALL 在最近可见 bar 的 OHLC 值距离不超过 8 CSS px 时，将创建或编辑的锚点吸附到像素距离最近的 OHLC 价格；Strong SHALL 忽略垂直距离并吸附到最近可见 bar 中像素距离最近的 OHLC 价格。整体移动绘图对象 SHALL 保留平移行为。Lock all、hide all 和 clear all SHALL 保留现有对象状态行为。每个 chart layout SHALL 保存当前 Magnet mode 并在加载时恢复；旧布局缺少该字段时 SHALL 使用 Off。加载的模式影响后续锚点创建与编辑，不修改已有绘图对象。

#### Scenario: OHLC 磁吸
- **WHEN** Weak Magnet 已启用，且锚点在可见 bar 的 high 8 CSS px 内被放置或编辑
- **THEN** 其价格锚定到 high；若容差内没有 OHLC 值，则保留指针价格

#### Scenario: Strong Magnet 忽略指针距离
- **WHEN** Strong Magnet 已启用，且锚点远离最近可见 bar 的 OHLC 价格被放置或编辑
- **THEN** 其价格锚定到最近可见 bar 中像素距离最近的 Open、High、Low 或 Close

#### Scenario: Magnet Off 保留自由放置
- **WHEN** Magnet Off 已启用，且锚点被放置或编辑
- **THEN** 其价格跟随指针且不进行 OHLC 吸附

#### Scenario: 批量控制
- **WHEN** 隐藏所有绘图对象，再显示全部并执行 clear all
- **THEN** 对象先被隐藏、随后恢复可见，最后从主图和 Object Tree 中移除

#### Scenario: 从已保存的布局恢复 Magnet mode
- **WHEN** 保存 Strong Magnet 布局、切换为 Off 后再加载该布局
- **THEN** 选择状态恢复为 Strong Magnet，后续创建或编辑的锚点使用 Strong Magnet 吸附

#### Scenario: 加载未保存 Magnet mode 的布局
- **WHEN** 加载省略 Magnet mode 字段的旧版布局
- **THEN** Magnet mode 为 Off，锚点跟随指针且不进行 OHLC 吸附

#### Scenario: 不同布局各自保存 Magnet mode
- **WHEN** 分别用 Weak Magnet 和 Strong Magnet 保存两个布局并依次加载
- **THEN** 每个布局恢复各自保存的模式

#### Scenario: 拒绝无效的已保存 Magnet mode
- **WHEN** 加载包含 Off、Weak Magnet、Strong Magnet 以外值的布局
- **THEN** 布局被拒绝，当前图表状态保持不变


### Requirement: 随 chart layout 持久化全局 Lock all 和 Hide all 状态
每个 chart layout SHALL 分别保存 Lock all 与 Hide all 开关状态，并在加载时恢复。缺少对应字段的旧布局 SHALL 对该开关使用 false。恢复全局开关不得改写绘图对象各自的 locked/hidden 状态。

#### Scenario: 恢复混合的全局模式
- **WHEN** 保存 Lock all 开启、Hide all 关闭的布局，然后切换两个开关并加载该布局
- **THEN** Lock all 恢复为开启，Hide all 恢复为关闭，绘图对象的 locked/hidden 状态保持原值

#### Scenario: 加载缺少全局模式字段的旧布局
- **WHEN** 加载未包含 Lock all 或 Hide all 字段的旧布局
- **THEN** 缺少字段对应的开关为关闭，绘图对象自身状态按布局内容恢复

#### Scenario: 不同布局独立保存全局模式
- **WHEN** 保存两个具有不同 Lock all/Hide all 组合的布局并依次加载
- **THEN** 每个布局恢复各自保存的组合，且不串到兄弟布局

#### Scenario: 拒绝无效的全局模式字段
- **WHEN** 加载 Lock all 或 Hide all 字段不是布尔值的布局
- **THEN** 布局被拒绝，当前图表状态保持不变

### Requirement: Clear all drawings feedback and cleanup
The Remove all drawing tools toolbar action SHALL be disabled with a specific no-drawings explanation when the chart has no drawing objects. Clearing from the toolbar, chart context menu or Quick Search SHALL remove all objects and selection, cancel pending drawing previews and rectangle placement, request a redraw, and remain reversible as one undo step.

#### Scenario: Empty toolbar state
- **WHEN** the chart has no drawing objects
- **THEN** Remove all drawing tools is disabled and explains that no drawing objects are available

#### Scenario: Clear from a supported entry point
- **WHEN** the user clears all drawings from the toolbar, chart context menu or Quick Search while objects exist
- **THEN** all drawing objects and selection are removed, pending previews and rectangle placement are cancelled, and the chart redraws

#### Scenario: Undo clear all
- **WHEN** the user undoes a clear-all action
- **THEN** the removed drawing objects and their per-object states are restored in one history step

#### Scenario: Clear action preserves global drawing modes
- **WHEN** all drawing objects are cleared
- **THEN** global lock, hide, magnet and stay-in-drawing-mode settings are unchanged
