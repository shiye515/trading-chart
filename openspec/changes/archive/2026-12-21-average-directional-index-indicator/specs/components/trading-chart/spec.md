# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十六种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Volume Weighted Moving Average、RSI、MACD、Percentage Price Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: ADX directional movement calculation
ADX SHALL default to period 14. The first bar of each valid run SHALL use high-low as true range and zero directional movement; subsequent bars SHALL select +DM or −DM only when its positive high/low movement strictly exceeds the opposite movement.

#### Scenario: ADX directional movement and ties
- **WHEN** successive valid bars have positive upward or downward high/low movement, including equal competing movements
- **THEN** the strictly larger positive movement is assigned to its matching DM series; ties and non-positive movements contribute zero

### Requirement: ADX Wilder calculation and recovery
ADX SHALL seed period-length smoothed true range/+DM/−DM from the first valid run, calculate +DI/−DI as 100 times smoothed DM divided by smoothed true range, and calculate DX as 100 times their absolute difference divided by their sum. ADX SHALL seed from period consecutive DX values and thereafter use Wilder smoothing. Zero denominators SHALL yield zero DI or DX values as applicable.

#### Scenario: ADX warm-up and bounds
- **WHEN** a valid run contains enough bars to seed directional values and then period DX values
- **THEN** +DI, −DI and ADX align to input bars, remain within 0–100, and are null before their respective warm-ups finish

#### Scenario: ADX invalid data and recovery
- **WHEN** required OHLC is non-finite, high is below low, or close is outside the bar range
- **THEN** all outputs become null and directional/ADX warm-ups restart from the next valid bar

#### Scenario: ADX numeric safety
- **WHEN** true-range, directional movement, smoothed values or ratios are non-finite
- **THEN** affected outputs are null and no emitted result is NaN or infinite

### Requirement: ADX pane and reference level
ADX, +DI and −DI SHALL render as three lines in a fixed 0–100 separate pane with a horizontal reference guide at 25 and a visible zero baseline; the pane SHALL share the chart's horizontal time view.

#### Scenario: ADX signed-direction pane
- **WHEN** Average Directional Index is added
- **THEN** ADX, +DI and −DI appear in a synchronized pane with 0–100 scale labels and the 25 guide
