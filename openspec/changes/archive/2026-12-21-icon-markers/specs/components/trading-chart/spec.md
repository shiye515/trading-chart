# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
Patterns 和 Prediction and measurement tools SHALL 保持不可用。Icons SHALL 可用并提供 Star、Flag、Circle、Arrow 标记菜单。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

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
- **WHEN** 点击 Patterns 或 Prediction and measurement tools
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

### Requirement: Icons 图标标记
Icons 菜单 SHALL 提供 Star、Flag、Circle、Arrow 四种原生图标标记。选择标记类型并在价格绘图区点击 SHALL 创建一个以单个 UTC 时间和原始价格为锚点的绘图对象，且不改变当前视野。未启用 Stay in drawing mode 时放置后 SHALL 返回 Cursor；启用时 SHALL 保持当前标记工具。标记 SHALL 遵循现有绘图对象的坐标、选择、锁定/隐藏、历史、布局和品种生命周期规则。

#### Scenario: Icons 菜单和激活态
- **WHEN** 打开 Icons 菜单并选择 Star
- **THEN** 菜单列出 Star、Flag、Circle、Arrow，Star 工具显示为激活状态

#### Scenario: 放置和重复标记
- **WHEN** 选择 Flag 并点击价格绘图区
- **THEN** 在该 UTC 时间和原始价格显示 Flag；Stay in drawing mode 关闭时返回 Cursor，开启时继续可点击放置 Flag

#### Scenario: 选择移动和历史
- **WHEN** 选择 Circle 标记并拖动主体，随后执行 Undo 和 Redo
- **THEN** 标记只沿时间/价格锚点移动，Undo/Redo 恢复移动前后位置

#### Scenario: 布局和图表生命周期
- **WHEN** 保存/加载含 Arrow 标记的布局，随后切换品种或数据源
- **THEN** 布局恢复 Arrow 类型与锚点，切换品种或数据源后旧标记清除
