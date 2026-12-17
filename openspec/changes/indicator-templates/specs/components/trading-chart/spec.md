# Spec Delta

## MODIFIED Requirements

### Requirement: 顶栏
组件顶部 SHALL 有高 38px 的顶栏。左组自左向右依次为：品种搜索、对比、周期、图表样式、指标、指标模板、撤销、重做；右组靠右依次为：保存、布局管理、分隔线、快速搜索、设置、全屏、快照。按钮高 38px、文字 14px；可用按钮悬停时显示圆角浅色底，切换类按钮激活时显示激活底色；每个按钮 SHALL 带悬停提示，其文字与 `aria-label` 一致。

#### Scenario: 顶栏按钮顺序
- **WHEN** 渲染 `TradingChart`
- **THEN** 顶栏的按钮按上述顺序出现，且品种按钮显示当前品种代码

#### Scenario: 可用对话框入口
- **WHEN** 渲染 `TradingChart` 且提供行情源、未传入静态 `data`
- **THEN** Compare、品种搜索、指标和设置入口可用，其余尚未实现的顶栏工具保持禁用

#### Scenario: Indicator templates 入口受存储能力控制
- **WHEN** 渲染图表且模板存储可用，或存储显式禁用/不可用
- **THEN** Indicator templates 按钮分别可用或不可用，并通过提示说明不可用原因；此状态不依赖行情源

### Requirement: 后续阶段才可用的控件
Patterns、Prediction and measurement tools、Annotation tools、Icons 和 Zoom in SHALL 保持不可用。Save chart layout 与 Chart layouts SHALL 在布局存储可用时可用，否则禁用并提示；Quick search SHALL 可用；Snapshot SHALL 打开菜单，菜单操作按当前浏览器能力启用或禁用。Fibonacci SHALL 可用；Undo/Redo SHALL 在对应绘图历史可用时启用，否则禁用并提示。Compare 在有可用 Datafeed 且未传入静态 `data` 时 SHALL 可用，其他情况不可用并提供提示；Indicator templates 按模板存储可用性启用；Measure 在静态数据与 Datafeed 图表中均可用。Timezone 与 Session 入口依可选择时区或有效 session 可用；光标、绘图、磁吸、保持模式、锁定、隐藏、清除和对象树按本规范对应规则可用。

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
- **WHEN** 点击 Patterns、Prediction and measurement tools、Annotation tools、Icons 或 Zoom in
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

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册五种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD 和 Bollinger Bands 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

## ADDED Requirements

### Requirement: 指标模板管理
Indicator templates SHALL 打开可访问的模板管理对话框，支持保存当前非空指标列表、重命名和删除模板。名称 SHALL 非空且在同一存储中唯一；保存或重命名为已占用名称时显示错误且保留原模板。无活动指标时保存入口不可用。存储读取或写入失败 SHALL 显示错误状态并保持当前图表不变。

#### Scenario: 保存和重命名模板
- **WHEN** 用户为当前指标列表输入唯一名称并保存，随后将模板重命名为另一可用名称
- **THEN** 模板列表显示保存与重命名后的名称，模板内容仍对应原指标设置

#### Scenario: 删除模板
- **WHEN** 用户删除一个已保存模板
- **THEN** 该模板从列表和存储移除，图表当前指标保持不变

#### Scenario: 存储错误
- **WHEN** 模板存储读取或写入失败
- **THEN** 对话框显示可访问错误提示，现有指标和图表保持可用

### Requirement: 应用指标模板
模板 SHALL 只保存指标定义 id 与输入值，不保存实例 id、行情或计算结果。应用模板时 SHALL 对当前已注册定义重新校验输入并为每个可用配置生成新的唯一实例 id；未知定义 SHALL 被跳过并说明，若没有任何可用配置则 SHALL 保持当前指标列表不变。受控 `indicators` 模式 SHALL 只通过 `onIndicatorsChange` 请求应用结果，未受控模式 SHALL 更新本地指标。

#### Scenario: 应用模板生成新实例
- **WHEN** 用户应用一个包含 SMA 与 RSI 的模板
- **THEN** 两个指标以模板参数重新加入，使用新的唯一实例 id，并按实例规则重算

#### Scenario: 缺少当前定义
- **WHEN** 模板包含当前未注册的指标定义
- **THEN** 该配置不应用并向用户说明；若模板没有剩余可用配置，当前指标列表不变

#### Scenario: 受控图表应用模板
- **WHEN** 在受控指标数组图表中应用模板
- **THEN** 调用 `onIndicatorsChange` 请求模板配置，父属性更新前当前图表指标不变

#### Scenario: 布局与模板分离
- **WHEN** 保存或加载图表布局
- **THEN** 布局只保存当前活动指标配置，不包含模板库记录
