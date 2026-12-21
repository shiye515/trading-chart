# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十七种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Awesome Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Vortex Indicator、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Awesome Oscillator calculation
Awesome Oscillator SHALL default to Fast Length 5 and Slow Length 34. It SHALL calculate the simple average of median price `(high + low) / 2` over each length and subtract the slow average from the fast average. Fast Length SHALL be less than Slow Length.

#### Scenario: AO formula and warm-up
- **WHEN** both average windows contain complete valid median-price data
- **THEN** AO emits `fastSMA - slowSMA` at the current bar, aligned to input timestamps; earlier bars are null

#### Scenario: AO invalid OHLC recovery
- **WHEN** high or low is non-finite, high is below low, or median-price arithmetic is non-finite
- **THEN** windows containing that bar are null and output resumes when both averages have complete valid windows

#### Scenario: AO period order and flat prices
- **WHEN** Fast Length is not less than Slow Length or median prices are constant over the slow window
- **THEN** invalid period order emits nulls; a valid flat window emits AO=0

### Requirement: Awesome Oscillator pane
AO SHALL render as a histogram in a separate pane with a visible zero baseline and a scale that includes all finite positive and negative values.

#### Scenario: AO signed histogram
- **WHEN** Awesome Oscillator is added
- **THEN** its histogram extends above and below zero in a synchronized pane without clipping finite values
