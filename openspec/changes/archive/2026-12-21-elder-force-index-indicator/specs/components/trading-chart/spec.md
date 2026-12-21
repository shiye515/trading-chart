# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册十八种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Chaikin Oscillator、Bollinger Bands、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Elder's Force Index calculation
Elder's Force Index SHALL default to an EMA length of 13. Raw force SHALL equal `(currentClose - previousClose) × currentVolume`, then be smoothed using an EMA seeded by a full-period SMA.

#### Scenario: Force Index formula and warm-up
- **WHEN** the input contains a complete valid sequence of price changes and volumes
- **THEN** raw force is the close change multiplied by current volume, and output begins after the EMA has a complete seed period

#### Scenario: Force Index invalid data and recovery
- **WHEN** current/previous close or current volume is invalid, or volume is negative
- **THEN** that force input is null, EMA warm-up resets, and output resumes only after a new complete valid EMA seed

## MODIFIED Requirements

### Requirement: Elder Force Index pane and zero baseline
Elder's Force Index SHALL display as a single line in a separate pane with an automatically scaled signed axis that includes zero and draws a zero baseline. The pane SHALL share horizontal time navigation with the price chart.

#### Scenario: Force Index signed pane
- **WHEN** Elder's Force Index is added
- **THEN** a separate line pane appears, displays positive and negative values around zero, and remains time-aligned with price bars
