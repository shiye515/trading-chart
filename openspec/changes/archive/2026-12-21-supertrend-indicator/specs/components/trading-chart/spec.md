# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Chaikin Oscillator、Bollinger Bands、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Accumulation/Distribution Line、Elder's Force Index、Donchian Channels 和 Supertrend 的唯一 id、名称及副图或叠加分类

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

### Requirement: Supertrend calculation
Supertrend SHALL default to ATR length 10 and multiplier 3. Basic bands SHALL be midpoint ± multiplier × ATR; final bands SHALL trail according to prior final bands and close, and trend SHALL reverse when close crosses the active opposing band.

#### Scenario: Supertrend bands and initialization
- **WHEN** ATR first becomes valid and valid bars continue
- **THEN** direction initializes up when close is at or above the basic midpoint, otherwise down; output uses lower final band for uptrend and upper final band for downtrend

#### Scenario: Supertrend trailing and reversal
- **WHEN** price remains in a trend or closes across the active final band
- **THEN** the active band trails according to the Supertrend recurrence; crossing above the upper band reverses to uptrend and crossing below the lower band reverses to downtrend

#### Scenario: Supertrend invalid data and recovery
- **WHEN** required OHLC is invalid or ATR is not available
- **THEN** the output is null and trend state resets; after ATR warms up again, trend initializes from the current close and basic bands

### Requirement: Supertrend price overlay
Supertrend SHALL render as a line overlay on the price pane using the shared price scale and candle time positions.

#### Scenario: Supertrend overlay
- **WHEN** Supertrend is added
- **THEN** the active trend band appears in the price pane and no separate indicator pane is allocated
