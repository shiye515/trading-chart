# Spec Delta

## MODIFIED Requirements

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、Horizontal Ray、垂直线、Cross line、Extended line 和射线类型菜单，几何形状入口打开矩形、椭圆、平行通道、Andrews' Pitchfork 与 Gann Box 类型菜单。Fibonacci retracement、Fibonacci Fan、Gann Fan、Fibonacci Channel、Fibonacci Time Zones 与 Trend-Based Fib Extension SHALL 各自提供独立的绘图入口。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏的工具按既有次序显示，对象树可用，其余未实现的绘图工具不可用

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

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

## ADDED Requirements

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
