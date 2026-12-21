# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
Patterns SHALL 保持不可用。Prediction and measurement tools SHALL 可用并提供 Price range、Long position、Short position 工具。Icons SHALL 可用并提供 Star、Flag、Circle、Arrow 标记菜单。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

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

## ADDED Requirements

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
