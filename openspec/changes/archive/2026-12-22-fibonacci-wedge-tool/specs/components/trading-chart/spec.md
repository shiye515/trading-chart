# Spec Delta

## MODIFIED Requirements

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、Horizontal Ray、垂直线、Cross line、Extended line 和射线类型菜单，几何形状入口打开矩形、椭圆、平行通道、Andrews' Pitchfork 与 Gann Box 类型菜单。Fibonacci retracement、Fibonacci Fan、Fibonacci Arcs、Fibonacci Circles、Fibonacci Spiral、Fibonacci Wedge、Gann Fan、Fibonacci Channel、Fibonacci Time Zones 与 Trend-Based Fib Extension SHALL 各自提供独立的绘图入口。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏的工具按既有顺序出现，对象树可用，其余未纳入首批的绘图工具不可用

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

## ADDED Requirements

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
