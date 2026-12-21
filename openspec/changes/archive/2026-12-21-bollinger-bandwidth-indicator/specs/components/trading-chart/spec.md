# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十四种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Bollinger Bandwidth calculation
Bollinger Bandwidth SHALL default to length 20 and deviation 2, using population standard deviation bands. It SHALL calculate `100 × (upperBand - lowerBand) / middleBand` on each complete valid close window.

#### Scenario: Bandwidth formula and warm-up
- **WHEN** a complete valid close window has a non-zero middle band
- **THEN** Bandwidth emits the percentage band width at the current bar; earlier bars are null

#### Scenario: Bandwidth flat band and zero middle
- **WHEN** a complete close window has zero deviation or a zero middle band
- **THEN** Bandwidth is zero for a zero-width band with a non-zero middle, and null for a zero middle

#### Scenario: Bandwidth invalid or unsafe data
- **WHEN** a close window is incomplete or band arithmetic is non-finite
- **THEN** Bandwidth is null for the affected window and resumes after a complete valid window

### Requirement: Bollinger Bandwidth pane
Bollinger Bandwidth SHALL render as one line in a synchronized separate pane with a visible zero baseline; the pane scale SHALL include zero and all finite output values.

#### Scenario: Bandwidth zero baseline
- **WHEN** Bollinger Bandwidth is added
- **THEN** its line appears in a synchronized pane on a scale that includes a visible zero baseline
