# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十二种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、MACD、Percentage Price Oscillator、TRIX、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: TRIX calculation
TRIX SHALL default to EMA length 18 and signal length 9. It SHALL calculate the percentage change of the triple-smoothed close from the preceding triple-smoothed value; signal SHALL be an EMA of valid TRIX values.

#### Scenario: TRIX formula and warm-up
- **WHEN** three EMA stages are valid on consecutive bars and a previous triple-smoothed value is available
- **THEN** TRIX equals `100 × (current tripleEMA - previous tripleEMA) / previous tripleEMA`; signal is emitted after a complete signal EMA warm-up

#### Scenario: TRIX zero reference and invalid recovery
- **WHEN** the previous triple-smoothed value is zero or close input is invalid
- **THEN** TRIX is null for that change; invalid source gaps restart all EMA stages, and signal warm-up restarts after a TRIX gap

#### Scenario: TRIX numeric safety
- **WHEN** a triple EMA, percent change, signal or histogram intermediate is non-finite
- **THEN** affected output values are null and no NaN or infinite values are emitted

## MODIFIED Requirements

### Requirement: TRIX pane
TRIX and signal SHALL render as two lines in a separate signed pane with an automatically scaled axis that includes zero and a visible zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: TRIX signed pane
- **WHEN** TRIX is added
- **THEN** TRIX and signal lines appear in a synchronized pane with positive and negative values around a visible zero baseline
