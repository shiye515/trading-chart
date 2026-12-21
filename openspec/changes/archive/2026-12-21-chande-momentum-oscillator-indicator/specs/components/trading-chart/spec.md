# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册三十一种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Price Volume Trend、Volume Weighted Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、MACD、Percentage Price Oscillator、TRIX、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Ultimate Oscillator、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Chande Momentum Oscillator calculation
CMO SHALL default to a 14-bar lookback of close changes and calculate `100 × (sum(gains) - sum(losses)) / (sum(gains) + sum(losses))`, where gains and losses are positive and negative close changes over the window.

#### Scenario: CMO formula and warm-up
- **WHEN** a complete valid period of close changes is available
- **THEN** CMO emits the signed momentum ratio at the current bar, remains between -100 and 100, and earlier bars are null

#### Scenario: CMO flat window and invalid recovery
- **WHEN** all changes in the valid window are zero or a required close is invalid
- **THEN** an all-flat window outputs zero; invalid windows are null and valid output resumes after a full period of new close changes

#### Scenario: CMO numeric safety
- **WHEN** a close change, rolling sum, denominator or final ratio is non-finite
- **THEN** the affected value is null and no NaN or infinite output is emitted

### Requirement: Chande Momentum Oscillator pane and reference levels
CMO SHALL render as a single line in a fixed -100 to 100 separate pane with zero and ±50 reference guides; the pane SHALL share the chart's horizontal time view.

#### Scenario: CMO bounded signed pane
- **WHEN** Chande Momentum Oscillator is added
- **THEN** its line appears in a synchronized pane with -100, -50, 0, 50 and 100 scale references
