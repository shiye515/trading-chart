# Spec Delta

## MODIFIED Requirements

### Requirement: 左侧工具栏
绘图区左侧 SHALL 有宽 52px 的工具栏。自上而下原有分组顺序保持不变；光标进入选择模式，趋势线入口打开趋势线、水平线、垂直线、Cross line 和射线类型菜单，几何形状入口打开矩形和椭圆类型菜单。对象树固定在底部。绘图对象 SHALL 由工具栏状态或主窗格点击控制，磁吸、保持绘图模式、锁定全部、隐藏全部和清除全部 SHALL 同步反映真实对象状态。工具栏收起及重开 SHALL 保留已创建对象和模式。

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

#### Scenario: 光标选择模式
- **WHEN** 绘图模式中激活 Cursor
- **THEN** 结束尚未提交的预览并进入选择模式，不改变已创建对象

#### Scenario: 工具栏收起与重开
- **WHEN** 收起后再次展开工具栏
- **THEN** 已保存对象、锁定/隐藏状态和当前绘图模式保持不变

## ADDED Requirements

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
