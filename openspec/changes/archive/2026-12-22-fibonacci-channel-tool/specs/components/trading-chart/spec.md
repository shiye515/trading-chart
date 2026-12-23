# Spec Delta

## MODIFIED Requirements

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、Horizontal Ray、垂直线、Cross line、Extended line 和射线类型菜单，几何形状入口打开矩形、椭圆和平行通道类型菜单。Fibonacci retracement、Fibonacci Fan、Fibonacci Time Zones、Fibonacci Channel 与 Trend-Based Fib Extension SHALL 各自提供独立的绘图入口。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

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

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

## ADDED Requirements

### Requirement: Fibonacci Channel level geometry
Three UTC/raw-price anchors SHALL define a baseline and a signed offset. The first two anchor times SHALL be distinct and increasing. Fibonacci Channel SHALL use ratios 0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618 and 2.618; in log mode it SHALL calculate the baseline and offset in log-price space.

#### Scenario: Project levels through the offset anchor
- **WHEN** the third anchor is a finite non-zero offset from the baseline
- **THEN** ratio 0 follows the baseline and ratio 1 passes through the third anchor time and price; higher ratios extend proportionally in the same direction

#### Scenario: Respect linear and logarithmic price modes
- **WHEN** create or view a Fibonacci Channel in a linear, percentage, indexed or logarithmic price mode
- **THEN** each level stays parallel in the active transformed price space; invalid non-positive log levels are omitted

#### Scenario: Reject a degenerate channel
- **WHEN** the baseline anchors share a time, a required anchor is invalid, or the offset is zero
- **THEN** no channel object is committed and no history step is added

### Requirement: Fibonacci Channel rendering and activation
The drawing toolbar and Quick Search SHALL provide Fibonacci Channel. Each valid ratio SHALL render as a labeled parallel level line from the baseline start to the visible right plot edge.

#### Scenario: Preview and commit a Fibonacci Channel
- **WHEN** select Fibonacci Channel, place two baseline anchors and then an offset anchor
- **THEN** previews follow each stage and the third anchor commits one channel with all configured levels and labels

#### Scenario: Cancel an incomplete channel
- **WHEN** place fewer than three anchors and press Escape
- **THEN** preview and handles are cleared and no channel object or history step is created

### Requirement: Fibonacci Channel editing and lifecycle
Fibonacci Channel SHALL store three UTC/raw-price anchors. Users SHALL be able to move the entire channel or edit each anchor; geometry and labels SHALL recalculate after edits. The drawing SHALL follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Move or edit channel anchors
- **WHEN** drag the channel body or any of its three handles
- **THEN** the body move translates all anchors and a handle move updates its corresponding anchor and recalculates all levels

#### Scenario: Persist and clear a channel
- **WHEN** undo/redo, save/load a layout, or change symbol/data source
- **THEN** history and layouts preserve all three anchors and channel state, and symbol/source changes clear the drawing with other chart-local drawings
