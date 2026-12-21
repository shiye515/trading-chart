# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十四种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Volume Weighted Moving Average、RSI、MACD、Percentage Price Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Percentage Price Oscillator calculation
PPO SHALL default to fast, slow and signal EMA lengths of 12, 26 and 9. PPO SHALL equal `100 × (fastEMA - slowEMA) / slowEMA`; signal SHALL be an EMA of valid PPO values and histogram SHALL equal PPO minus signal.

#### Scenario: PPO formula and warm-up
- **WHEN** sufficient valid closes produce both EMAs and the signal EMA warms up
- **THEN** PPO, signal and histogram align to input bars; the main PPO line starts when fast and slow EMAs are valid, while signal and histogram start only after the signal period is available

#### Scenario: PPO zero denominator and invalid data
- **WHEN** the slow EMA is zero or required close data is invalid
- **THEN** PPO is null; signal warm-up restarts after the gap and resumes after a complete valid signal period

#### Scenario: PPO finite signed values
- **WHEN** valid fast and slow EMA values produce negative, zero or positive PPO values
- **THEN** the ratio is not clamped to fixed bounds and all emitted PPO, signal and histogram values are finite

### Requirement: Percentage Price Oscillator pane
PPO SHALL render PPO and signal as lines and histogram as columns in a separate signed pane; the pane's scale SHALL include zero and show a zero baseline.

#### Scenario: PPO pane and baseline
- **WHEN** Percentage Price Oscillator is added
- **THEN** PPO, signal and histogram appear in a synchronized separate pane with positive and negative values around a visible zero baseline
