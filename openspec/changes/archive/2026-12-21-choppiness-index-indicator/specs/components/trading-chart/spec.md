# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十二种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Price Volume Trend、Volume Weighted Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、MACD、Percentage Price Oscillator、TRIX、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Ultimate Oscillator、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Choppiness Index calculation
CHOP SHALL default to a 14-bar period of valid OHLC bars and calculate `100 × log10(sum(trueRange) / (highestHigh - lowestLow)) / log10(period)`. True range SHALL compare each bar's high/low with the previous close; the first bar of a valid run SHALL use high-low. The period SHALL be at least 2.

#### Scenario: CHOP formula and warm-up
- **WHEN** a complete valid OHLC period is available
- **THEN** CHOP emits at the current bar, aligned to input timestamps, within 0–100; earlier bars are null

#### Scenario: CHOP zero range
- **WHEN** the highest high equals the lowest low in a complete window
- **THEN** CHOP is null because the range ratio is undefined

#### Scenario: CHOP invalid OHLC recovery
- **WHEN** OHLC is non-finite, high is below low, or close is outside the bar range
- **THEN** any window containing the invalid bar is null, prior close is reset, and outputs resume after a complete valid period beginning with the next valid bar

#### Scenario: CHOP numeric safety
- **WHEN** true range, accumulated range, range ratio or logarithm is non-finite or non-positive
- **THEN** the affected output is null and no NaN or infinite value is emitted

### Requirement: Choppiness Index pane and reference guides
CHOP SHALL render as one line in a fixed 0–100 separate pane with horizontal guides at 38.2 and 61.8; the pane SHALL share the chart's horizontal time view.

#### Scenario: CHOP bounded pane
- **WHEN** Choppiness Index is added
- **THEN** its line appears in a synchronized pane with 0 and 100 scale boundaries and 38.2/61.8 reference guides
