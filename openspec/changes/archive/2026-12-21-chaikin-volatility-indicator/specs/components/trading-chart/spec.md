# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig`、`IndicatorCalculationContext` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。指标定义的 `calculate` SHALL 接受可选计算上下文，可提供交易所时区、session 描述、session mode 和 chart interval duration。省略定义时注册四十一种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Awesome Oscillator、Chaikin Oscillator、Chaikin Volatility、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Stochastic RSI、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Vortex Indicator、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average、VWAP、Pivot Points Standard 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Chaikin Volatility calculation
Chaikin Volatility SHALL default to a 10-bar EMA length and a 10-bar ROC length. It SHALL compute the percentage change of an EMA of valid `high-low` ranges from the EMA `rocLength` bars earlier. EMA SHALL use a complete-period SMA seed. Invalid ranges SHALL restart warm-up; a zero reference EMA or non-finite result SHALL output null.

#### Scenario: Chaikin Volatility formula and warm-up
- **WHEN** current and lagged EMA values exist and the full EMA/ROC window is valid
- **THEN** output `100 × (currentEMA - previousEMA) / previousEMA` at the current source bar; earlier values are null

#### Scenario: Chaikin Volatility invalid recovery
- **WHEN** a bar has non-finite high/low or `high < low`
- **THEN** the EMA and lag comparison window restart, and output resumes only when all needed values are valid again

#### Scenario: Chaikin Volatility zero reference
- **WHEN** the EMA `rocLength` bars earlier is zero
- **THEN** the output is null and never NaN or infinite

#### Scenario: Chaikin Volatility numeric safety
- **WHEN** range, EMA, percentage change or intermediate arithmetic is non-finite
- **THEN** the affected output is null while other valid windows remain available

### Requirement: Chaikin Volatility pane and zero baseline
Chaikin Volatility SHALL render as one line in its own pane. Its automatic scale SHALL include zero, and the pane SHALL draw a visible zero baseline.

#### Scenario: Chaikin Volatility pane
- **WHEN** add Chaikin Volatility with positive and negative output values
- **THEN** the line appears in a synchronized separate pane with the zero baseline and without changing the main price series
