# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十九种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Price Volume Trend、Volume Weighted Moving Average、RSI、MACD、Percentage Price Oscillator、TRIX、True Strength Index、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: True Strength Index calculation
TSI SHALL default to long EMA 25, short EMA 13 and signal EMA 7. It SHALL calculate `100 × EMA(EMA(momentum, long), short) / EMA(EMA(abs(momentum), long), short)`, where momentum is the close change; signal SHALL be an EMA of valid TSI values.

#### Scenario: TSI formula and warm-up
- **WHEN** valid closes provide enough momentum observations for both smoothing stages
- **THEN** TSI aligns to input bars and remains between -100 and 100; the signal line begins after its complete EMA warm-up

#### Scenario: TSI flat momentum
- **WHEN** the smoothed absolute momentum is zero after warm-up
- **THEN** TSI outputs the neutral value 0

#### Scenario: TSI invalid data and recovery
- **WHEN** close data is non-finite
- **THEN** TSI and signal outputs are null while all EMA stages restart; after a valid close-to-close change run warms up, outputs resume

#### Scenario: TSI numeric safety
- **WHEN** smoothed momentum or its absolute denominator produces non-finite arithmetic
- **THEN** affected TSI/signal values are null and no NaN or infinite outputs are emitted

## MODIFIED Requirements

### Requirement: TSI pane and reference levels
TSI and signal SHALL render as two lines in a fixed -100 to 100 separate pane with zero and ±25 reference guides; the pane SHALL share the chart's horizontal time view.

#### Scenario: TSI bounded signed pane
- **WHEN** True Strength Index is added
- **THEN** TSI and signal appear in a synchronized pane with -100, -25, 0, 25 and 100 scale references
