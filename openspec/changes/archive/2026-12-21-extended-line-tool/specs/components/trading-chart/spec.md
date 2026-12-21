# Spec Delta

## MODIFIED Requirements

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、垂直线、Cross line、Extended line 和射线类型菜单，几何形状入口打开矩形和椭圆类型菜单。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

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

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

## ADDED Requirements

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
