# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Price Volume Trend、Volume Weighted Moving Average、RSI、MACD、Percentage Price Oscillator、TRIX、True Strength Index、Ultimate Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Ultimate Oscillator calculation
Ultimate Oscillator SHALL default to periods 7, 14 and 28 with weights 4, 2 and 1. For each valid bar, buying pressure SHALL equal `close - min(low, previousClose)` and true range SHALL equal `max(high, previousClose) - min(low, previousClose)`; the first bar of each valid run SHALL use close-low and high-low respectively. The output SHALL be `100 × (4 × average7 + 2 × average14 + average28) / 7`, where each average is the rolling sum of buying pressure divided by true range.

#### Scenario: Ultimate Oscillator formula and warm-up
- **WHEN** all three lookback windows contain complete valid buying-pressure and true-range values
- **THEN** the oscillator is emitted at the current bar, aligned to input timestamps, between 0 and 100; earlier bars are null

#### Scenario: Ultimate Oscillator flat window
- **WHEN** a rolling window has zero total true range
- **THEN** that window's average buying pressure is zero

#### Scenario: Ultimate Oscillator invalid OHLC recovery
- **WHEN** OHLC is non-finite, high is below low, or close is outside the bar range
- **THEN** affected windows are null; the next valid bar begins a new run using its own high-low and close-low values, and outputs resume after all periods warm up

#### Scenario: Ultimate Oscillator numeric safety
- **WHEN** buying pressure, true range, rolling sums or the final oscillator is non-finite
- **THEN** the affected output is null and no NaN or infinite values are emitted

### Requirement: Ultimate Oscillator pane and reference guides
Ultimate Oscillator SHALL render as a single line in a fixed 0–100 separate pane with horizontal guides at 30 and 70 and a zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: Ultimate Oscillator bounded pane
- **WHEN** Ultimate Oscillator is added
- **THEN** its line appears in a synchronized pane with 0, 30, 70 and 100 scale references
