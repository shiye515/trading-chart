# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十五种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Volume Weighted Moving Average、RSI、MACD、Percentage Price Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Elder's Force Index 和 Hull Moving Average 的唯一 id、名称及副图或叠加分类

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

### Requirement: Hull Moving Average calculation
HMA SHALL default to length 9 and calculate `WMA(2 × WMA(close, round(length/2)) - WMA(close, length), round(sqrt(length)))`. WMA SHALL give weights 1 through length from oldest to newest bar.

#### Scenario: HMA formula and warm-up
- **WHEN** all weighted-average stages have complete valid close windows
- **THEN** HMA emits the formula result aligned to the current input bar; earlier values are null

#### Scenario: HMA invalid data and recovery
- **WHEN** any close required by an HMA stage is non-finite
- **THEN** affected outputs are null and resume after every stage has enough consecutive valid inputs to warm up again

#### Scenario: HMA finite output
- **WHEN** weighted-average arithmetic produces a non-finite intermediate or result
- **THEN** the affected output is null and other bars are independently evaluated

### Requirement: Hull Moving Average price overlay
HMA SHALL render as a line overlay on the price pane using the shared price scale and candle time positions.

#### Scenario: HMA price overlay
- **WHEN** Hull Moving Average is added
- **THEN** its line appears in the price pane without allocating a separate pane
