# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册十九种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Chaikin Oscillator、Bollinger Bands、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Accumulation/Distribution Line、Elder's Force Index 和 Donchian Channels 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

## MODIFIED Requirements

### Requirement: Donchian Channels calculation
Donchian Channels SHALL default to a 20-bar lookback. The upper line SHALL equal the highest high in the current lookback, the lower line SHALL equal the lowest low, and the middle line SHALL equal their arithmetic midpoint.

#### Scenario: Donchian lines and warm-up
- **WHEN** a complete valid lookback window is available
- **THEN** upper, lower, and middle values are emitted at the current bar and align one-to-one with the input timestamps; earlier bars are null

#### Scenario: Donchian invalid-window recovery
- **WHEN** any required high or low in the lookback is non-finite or high is below low
- **THEN** all three lines are null for windows containing that bar and resume when a complete valid window is available

## ADDED Requirements

### Requirement: Donchian Channels price overlay
Donchian Channels SHALL render upper, middle, and lower lines over the price pane using the shared price scale and candle time positions.

#### Scenario: Donchian price overlay
- **WHEN** Donchian Channels is added
- **THEN** three lines appear in the price pane and no separate indicator pane is added
