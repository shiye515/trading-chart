# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十七种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Price Volume Trend、Volume Weighted Moving Average、RSI、MACD、Percentage Price Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Price Volume Trend calculation
PVT SHALL have no inputs, begin at zero on the first valid close/volume bar, and add `volume × (close - previousClose) / previousClose` on each subsequent valid bar with a non-zero previous close.

#### Scenario: PVT formula and initial value
- **WHEN** consecutive valid bars have finite non-zero reference closes
- **THEN** the first valid bar outputs zero and later values accumulate each bar's volume-weighted percentage close change

#### Scenario: PVT invalid data and recovery
- **WHEN** close or volume is invalid, volume is negative, or the previous close is zero
- **THEN** the affected output is null, the running total is retained, and a new valid close becomes the reference for later changes

#### Scenario: PVT overflow reset
- **WHEN** percentage change, volume contribution or cumulative PVT becomes non-finite
- **THEN** the current output is null, the running total resets to zero, and the next valid bar reinitializes at zero

## MODIFIED Requirements

### Requirement: Price Volume Trend pane
PVT SHALL render as a single line in a separate pane with an automatically scaled signed axis that includes zero and draws a zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: PVT signed pane
- **WHEN** Price Volume Trend is added
- **THEN** its line appears in a synchronized separate pane with positive and negative values centered around a visible zero baseline
