# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册十六种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Bollinger Bands、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R 和 Accumulation/Distribution Line 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

### Requirement: Accumulation/Distribution Line calculation
Accumulation/Distribution Line SHALL 无输入参数，并使用 money-flow multiplier × volume 累计得到 ADL。Multiplier 为 `((close-low)-(high-close))/(high-low)`；平坦 high-low range 的 multiplier 为 0。

#### Scenario: ADL formula and initial value
- **WHEN** 计算有效 OHLCV bar
- **THEN** 首个有效 ADL 等于该 bar 的 money-flow volume；后续 ADL 等于此前累计值加当前 money-flow volume

#### Scenario: ADL flat range and invalid recovery
- **WHEN** high 等于 low，或 OHLCV 无效后出现后续有效 bar
- **THEN** 平坦区间不改变累计值；无效 bar 输出空值且保留累计值，下一有效 bar 加入当前资金流后恢复输出

#### Scenario: ADL overflow
- **WHEN** money-flow volume 或累计值计算产生非有限结果
- **THEN** 当前 bar 输出空值且将累计值重置为零，后续有效 bar 可重新累计

### Requirement: Accumulation/Distribution Line pane
Accumulation/Distribution Line SHALL 在独立副图显示单线，并使数值轴包含零和绘制零基线；副图 SHALL 与价格主图共享横向视野。

#### Scenario: ADL separate pane and zero baseline
- **WHEN** 添加 Accumulation/Distribution Line
- **THEN** 显示独立累计线副图，数值轴包含零且绘制零基线
