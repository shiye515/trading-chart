# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十三种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、MACD、Percentage Price Oscillator、TRIX、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Bollinger %B calculation
Bollinger %B SHALL default to length 20 and deviation 2, using population standard deviation bands. It SHALL calculate `(close - lowerBand) / (upperBand - lowerBand)` over each complete valid close window and preserve values below 0 or above 1.

#### Scenario: %B formula and warm-up
- **WHEN** a complete valid close window is available
- **THEN** %B emits at the current bar, aligned to input timestamps; earlier bars are null

#### Scenario: %B flat band
- **WHEN** a complete close window has zero band width
- **THEN** %B emits the neutral value 0.5

#### Scenario: %B invalid or unsafe data
- **WHEN** a close window is incomplete or a band, ratio or intermediate is non-finite
- **THEN** %B is null for the affected window and resumes after a complete valid window

### Requirement: Bollinger %B pane and reference guides
Bollinger %B SHALL render as one line in a synchronized separate pane whose scale includes 0 and 1, with reference guides at 0 and 1. Values outside that interval SHALL remain visible.

#### Scenario: %B reference pane
- **WHEN** Bollinger %B is added
- **THEN** its line appears in a synchronized pane with 0 and 1 reference guides, extending the scale to display overshoot values
