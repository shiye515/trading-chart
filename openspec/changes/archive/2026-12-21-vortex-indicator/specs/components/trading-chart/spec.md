# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十六种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Vortex Indicator、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Vortex Indicator calculation
Vortex Indicator SHALL default to period 14 and calculate +VI and −VI as the rolling sums of positive and negative vortex movement divided by the rolling sum of true range over the same period. Positive movement SHALL equal `abs(currentHigh - previousLow)` and negative movement SHALL equal `abs(currentLow - previousHigh)`; true range SHALL use high-low and gaps from the previous close.

#### Scenario: Vortex warm-up and formula
- **WHEN** a complete period of valid movement and true-range values is available after a valid prior bar
- **THEN** +VI and −VI emit together at the current bar, aligned to input timestamps; earlier bars are null

#### Scenario: Vortex invalid OHLC recovery
- **WHEN** high, low or close is non-finite, high is below low, or close is outside the bar range
- **THEN** outputs for windows containing the invalid bar are null and both movement references reset; output resumes after a new prior bar and a complete valid period

#### Scenario: Vortex zero range and numeric safety
- **WHEN** rolling true-range sum is zero or movement, sums or ratios are non-finite
- **THEN** affected +VI and −VI values are null and no NaN or infinite output is emitted

### Requirement: Vortex Indicator pane and reference
Vortex Indicator SHALL render +VI and −VI as two lines in a separate autoscaled pane whose scale includes 0 and 1, with a horizontal reference guide at 1.0; values above 1 SHALL remain visible.

#### Scenario: Vortex reference pane
- **WHEN** Vortex Indicator is added
- **THEN** both lines appear in a synchronized pane with the 1.0 guide and a scale that preserves values above 1
