# Spec Delta

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
Patterns SHALL 保持不可用。Prediction and measurement tools SHALL 可用并提供 Price range 工具。Icons SHALL 可用并提供 Star、Flag、Circle、Arrow 标记菜单。Annotation tools SHALL 可用并提供 Text 注释工具。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用；Zoom in 在价格绘图区可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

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

### Requirement: Price range 测量绘图
Prediction and measurement tools 菜单 SHALL 提供 Price range 工具。拖动两个时间/价格锚点 SHALL 创建一个持久的半透明矩形测量对象，显示有符号价格差、百分比变化、经过的 K 线间隔数和时间跨度；视野不变。Price range SHALL 使用原始价格锚点，宽、高均达到 8 CSS 像素后才创建对象，支持选择、移动、改点、锁定/隐藏、删除、Undo/Redo 和布局保存/恢复；新测量 SHALL 替换当前 Price range 对象。

#### Scenario: 创建量程并计算统计
- **WHEN** 选择 Price range 并从某时间/价格拖动到另一点后释放
- **THEN** 图表显示锚定两个 UTC 时间/原始价格的测量矩形及其价格差、百分比、K 线间隔和时间跨度，当前视野保持不变

#### Scenario: 短拖动不创建量程
- **WHEN** 点击图表或拖动宽、高任一小于 8 CSS 像素后释放
- **THEN** 不创建 Price range 对象且视野不变

#### Scenario: 移动并修改量程
- **WHEN** 选择 Price range 对象并拖动主体或端点
- **THEN** 主体移动两个锚点，端点仅修改对应锚点，统计标签按新锚点重算

#### Scenario: 替换、撤销与重做
- **WHEN** 新建另一个 Price range 后执行 Undo 和 Redo
- **THEN** 新量程替换旧量程，Undo 恢复旧对象，Redo 恢复新对象

#### Scenario: 布局持久化和品种清理
- **WHEN** 保存/加载包含 Price range 的布局，随后切换品种或数据源
- **THEN** 布局恢复量程锚点及样式；切换品种或数据源后旧量程清除

#### Scenario: 与临时 Measure 的区分
- **WHEN** 保存布局或撤销/重做，图表同时曾使用 Measure 和 Price range
- **THEN** Price range 按绘图对象规则保存并进入历史；临时 Measure 不写入布局或历史
