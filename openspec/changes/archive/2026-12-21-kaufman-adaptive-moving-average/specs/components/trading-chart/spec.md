# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十五种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Kaufman's Adaptive Moving Average calculation
KAMA SHALL default to Efficiency Ratio Length 10, Fast Length 2 and Slow Length 30. It SHALL seed each valid close run with an SMA of Length closes, then use the efficiency ratio and squared interpolated fast/slow smoothing constant to adapt each following value.

#### Scenario: KAMA seed and adaptive formula
- **WHEN** a complete valid seed window and a subsequent efficiency window are available
- **THEN** KAMA first emits the seed SMA, then updates as `previousKAMA + smoothingConstant × (close - previousKAMA)`, where `smoothingConstant = (ER × (fastSC - slowSC) + slowSC)^2`, `fastSC = 2/(fast+1)`, `slowSC = 2/(slow+1)`, and `ER = abs(close - close[length bars ago]) / sum(abs(close changes))`

#### Scenario: KAMA flat volatility and invalid periods
- **WHEN** the efficiency window has zero total volatility or Fast Length is not less than Slow Length
- **THEN** zero volatility uses ER 0; invalid period ordering emits null until valid Fast/Slow inputs are provided

#### Scenario: KAMA invalid close recovery
- **WHEN** a close is non-finite
- **THEN** KAMA and its seed reset; output resumes after a complete new seed window and a valid following efficiency window

#### Scenario: KAMA numeric safety
- **WHEN** efficiency, volatility, smoothing constant or the next KAMA is non-finite
- **THEN** the affected output is null, state resets and no NaN or infinite value is emitted

### Requirement: KAMA overlay
KAMA SHALL render as a single line over the price plot using the main price scale and synchronized time view.

#### Scenario: KAMA price overlay
- **WHEN** Kaufman's Adaptive Moving Average is added
- **THEN** its line overlays the candles without creating a separate pane
