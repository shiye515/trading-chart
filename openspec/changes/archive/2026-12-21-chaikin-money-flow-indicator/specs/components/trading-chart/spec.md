# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十三种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Volume Weighted Moving Average、RSI、MACD、Chaikin Oscillator、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Elder's Force Index 和 Chaikin Money Flow 的唯一 id、名称及副图或叠加分类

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

### Requirement: Chaikin Money Flow calculation
Chaikin Money Flow SHALL default to a 20-bar lookback. For each bar, money-flow multiplier SHALL equal `((close-low)-(high-close))/(high-low)` and equal zero when high equals low; CMF SHALL equal the rolling sum of multiplier × volume divided by rolling volume.

#### Scenario: CMF formula and warm-up
- **WHEN** a complete valid window with positive total volume is available
- **THEN** CMF emits the rolling money-flow ratio at the current bar, remains within -1 to 1, and earlier bars are null

#### Scenario: CMF flat range
- **WHEN** a valid bar has equal high and low within a complete window
- **THEN** that bar contributes zero money-flow volume and its volume remains in the window denominator

#### Scenario: CMF invalid data and zero volume
- **WHEN** a window contains non-finite OHLCV, negative volume, high below low, close outside the high-low range, or total volume zero
- **THEN** CMF is null for that window and resumes when a complete valid window with positive total volume is available

#### Scenario: CMF overflow
- **WHEN** a multiplier, money-flow volume, rolling sum or final ratio is non-finite
- **THEN** the affected window is null and other windows are evaluated independently

### Requirement: Chaikin Money Flow pane
Chaikin Money Flow SHALL render as a single line in a separate pane with an automatically scaled signed axis that includes zero and draws a zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: CMF signed pane
- **WHEN** Chaikin Money Flow is added
- **THEN** its line appears in a synchronized separate pane with positive and negative values centered around a visible zero baseline
