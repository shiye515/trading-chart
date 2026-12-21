# components/trading-chart Specification (delta)

## MODIFIED Requirements

### Requirement: 后续阶段才可用的控件
对比、指标模板、保存、布局管理、快速搜索、快照、除对象树外的绘图工具、时区和交易时段 SHALL 标记 `aria-disabled="true"`，忽略点击、跳过 Tab、降低不透明度并提示暂不可用。撤销与重做在历史为空时不可用。Indicators 入口 SHALL 打开可搜索指标选择器。价格轴控件按价格轴规则启用。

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
- **WHEN** 点击对比、保存或任一尚未接入的绘图工具
- **THEN** 图表状态不变，控件仍带不可用提示

#### Scenario: 指标选择器空状态
- **WHEN** 搜索没有匹配的已注册指标定义
- **THEN** 显示无可用指标的提示，不添加指标且图表保持不变

#### Scenario: 对象树空状态
- **WHEN** 打开对象树且图表没有绘图对象
- **THEN** 面板显示空状态，图表保持不变

## ADDED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint` 和 `IndicatorConfig` 类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators` 与 `onIndicatorsChange` 可选属性；省略定义时注册五种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD 和 Bollinger Bands 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

### Requirement: 指标实例管理
指标选择 SHALL 为指标添加一个带唯一实例 id 的配置，每个配置可独立设置输入参数并移除。指标数组受 `indicators` 控制时 SHALL 仅通过 `onIndicatorsChange` 请求变更；未受控时 SHALL 使用 `defaultIndicators` 初始化并内部维护。

#### Scenario: 添加和移除实例
- **WHEN** 依次添加两个相同 SMA，再移除其中一个实例
- **THEN** 另一实例与其计算结果保留

#### Scenario: 受控指标数组
- **WHEN** 使用受控数组添加 RSI
- **THEN** 回调收到包含 RSI 的下一数组，而父属性更新前现有实例不变

#### Scenario: 修改指标参数
- **WHEN** 在指标设置中把 SMA 周期从 9 改为 20
- **THEN** 只更新所选实例并重新计算它的结果

### Requirement: 内置指标计算
内置 SMA/EMA 默认长度为 9，RSI 为 14，MACD 为 12/26/9，Bollinger Bands 为 20/2。SMA 使用收盘简单平均；EMA 以首个完整周期 SMA 为种子并使用 `2/(n+1)`；RSI 使用 Wilder 平滑；MACD 使用快慢 EMA 差及信号 EMA；布林带使用周期均值和总体标准差。预热不足处 SHALL 返回空值，输出时间顺序与输入一一对应，不修改输入。

#### Scenario: 预热和数值稳定
- **WHEN** 以不足 26 根数据计算 MACD，且以恒定收盘价计算 RSI
- **THEN** 未预热的值为空，RSI 在变动为零时为 50，所有有限结果均不为无穷值

#### Scenario: 直播修订
- **WHEN** 同一时间的最新 K 线被 feed 修订
- **THEN** 受影响的指标数值随当前 OHLCV 重算，不新增重复时间点

### Requirement: 指标叠加与副图布局
SMA、EMA 与 Bollinger Bands SHALL 叠加于价格主图并使用主图统一的价格映射。RSI 与 MACD SHALL 各自拥有副图和自动数值轴；所有窗格共享横向时间视野、周期切换与十字光标时间位置。副图 SHALL 可见且仅在存在对应实例时占用空间。

#### Scenario: 主图叠加
- **WHEN** 添加 EMA 与 Bollinger Bands
- **THEN** 两个指标绘制于价格窗格内且不覆盖蜡烛和成交量的视觉层级

#### Scenario: 多个副图
- **WHEN** 同时添加 RSI 和 MACD
- **THEN** 显示两个纵向堆叠的副图，每个窗格具有自己的数值刻度和图例

#### Scenario: 横向联动
- **WHEN** 平移、缩放或切换周期
- **THEN** 所有副图与价格主图显示相同时间范围

### Requirement: 指标图例与设置
每个活动指标 SHALL 在图例显示名称与当前所指 K 线的输出值；指针离开后恢复最新可计算值。图例项 SHALL 提供设置与移除入口；预热中的空值显示占位符，不显示 NaN 或 Infinity。

#### Scenario: 指标值跟随十字光标
- **WHEN** 指针移动至某个预热完成的 K 线
- **THEN** 图例显示该时间点计算值；指针离开后显示最后一根有效计算值

#### Scenario: 移除副图
- **WHEN** 移除 RSI 实例
- **THEN** RSI 图例与副图一同消失，其余指标和时间轴保持同步

### Requirement: 指标计算与数据生命周期
指标 SHALL 使用当前品种、周期聚合后的原始 OHLCV 顺序计算，不受图表样式转换影响。历史前取、周期切换、品种切换和实时更新 SHALL 使对应指标重算或失效清理；主题切换和平移 SHALL 保留实例配置。非有限输入 SHALL 产生空值并保持剩余图表可用。

#### Scenario: 样式切换
- **WHEN** 在 Heikin Ashi 与普通蜡烛之间切换
- **THEN** 指标数值保持基于相同原始聚合收盘计算

#### Scenario: 品种切换清理
- **WHEN** 切换到另一 symbol
- **THEN** 指标配置保留，按新品种数据重算，旧品种计算结果不显示
