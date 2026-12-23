# Spec Delta

## MODIFIED Requirements

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、Horizontal Ray、垂直线、Cross line、Extended line 和射线类型菜单，几何形状入口打开矩形、椭圆和平行通道类型菜单。Fibonacci retracement、Fibonacci Fan、Gann Fan、Fibonacci Channel、Fibonacci Time Zones 与 Trend-Based Fib Extension SHALL 各自提供独立的绘图入口。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

#### Scenario: 工具栏结构
- **WHEN** 渲染 `TradingChart`
- **THEN** 左侧工具栏的工具按既有次序显示，Fibonacci Fan 后显示 Gann Fan，对象树可用，其余未实现的绘图工具不可用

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

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

## ADDED Requirements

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
