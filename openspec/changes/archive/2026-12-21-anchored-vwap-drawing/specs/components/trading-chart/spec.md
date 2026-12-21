# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
Patterns SHALL 保持不可用。Prediction and measurement tools SHALL 可用并提供 Price range、Date and Price Range、Anchored VWAP、Long position、Short position 工具。Icons SHALL 可用并提供 Star、Flag、Circle、Arrow 标记菜单。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in SHALL 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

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

#### Scenario: 选择 Anchored VWAP
- **WHEN** 打开 Prediction and measurement tools 并选择 Anchored VWAP
- **THEN** 菜单关闭，Anchored VWAP 工具变为活动状态

## ADDED Requirements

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
