# Spec Delta

## MODIFIED Requirements

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、垂直线、Cross line、Extended line 和射线类型菜单，几何形状入口打开矩形、椭圆和平行通道类型菜单。Fibonacci retracement 与 Trend-Based Fib Extension SHALL 各自提供独立的绘图入口。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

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

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

## ADDED Requirements

### Requirement: Trend-Based Fibonacci Extension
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
