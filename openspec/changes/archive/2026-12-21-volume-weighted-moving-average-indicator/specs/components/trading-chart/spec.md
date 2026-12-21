# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十二种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Chaikin Oscillator、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Elder's Force Index 和 Volume Weighted Moving Average 的唯一 id、名称及副图或叠加分类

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

### Requirement: Volume Weighted Moving Average calculation
VWMA SHALL default to a 20-bar lookback and calculate `sum(close × volume) / sum(volume)` over the complete rolling window.

#### Scenario: VWMA calculation and warm-up
- **WHEN** a complete valid window with positive total volume is available
- **THEN** VWMA emits the volume-weighted average close at the current bar; earlier bars are null

#### Scenario: VWMA invalid data and zero volume
- **WHEN** a window contains a non-finite close/volume, negative volume, or has a total volume of zero
- **THEN** the output is null for that window and resumes when a complete valid window with positive volume is available

#### Scenario: VWMA overflow
- **WHEN** a weighted product, sum or final VWMA is non-finite
- **THEN** that window's output is null and other windows are independently evaluated

### Requirement: Volume Weighted Moving Average price overlay
VWMA SHALL render as a line overlay on the price pane using the shared price scale and candle time positions.

#### Scenario: VWMA overlay
- **WHEN** Volume Weighted Moving Average is added
- **THEN** its line appears in the price pane and no separate pane is allocated
