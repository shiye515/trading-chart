# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
Patterns SHALL 保持不可用。Prediction and measurement tools SHALL 可用并提供 Price range、Date and Price Range、Long position、Short position 工具。Icons SHALL 可用并提供 Star、Flag、Circle、Arrow 标记菜单。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

#### Scenario: 不可用控件
- **WHEN** 点击上述不可用按钮
- **THEN** 图表状态不变，图表样式按钮仍可打开菜单

#### Scenario: 不可用切换控件显示激活态
- **WHEN** 某个切换控件在激活状态下不可用
- **THEN** 该控件同时具有 `aria-disabled="true"` 和 `aria-pressed="true"`，点击后状态不变

#### Scenario: 自动缩放初始激活
- **WHEN** 默认渲染图表
- **THEN** 自动缩放按钮可用且具有 `aria-pressed="true"`

#### Scenario: 尚未实现的控件
- **WHEN** 点击 Patterns
- **THEN** 图表状态不变，控件带不可用提示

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

## ADDED Requirements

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
