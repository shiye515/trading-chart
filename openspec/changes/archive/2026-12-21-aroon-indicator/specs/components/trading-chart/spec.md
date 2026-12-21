# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册二十一种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Chaikin Oscillator、Bollinger Bands、Volume、Stochastic Oscillator、Aroon Indicator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Aroon calculation
Aroon Indicator SHALL default to a 25-bar lookback and output Aroon Up/Down as `100 × (period - barsSinceExtreme) / period` using the current bar plus the prior `period` bars. The most recent tied extreme SHALL be used.

#### Scenario: Aroon values and first complete window
- **WHEN** a complete valid `period + 1` window of highs and lows is available
- **THEN** Up and Down are aligned to the current input bar, remain within 0–100, and equal 100 when the current bar makes the respective extreme

#### Scenario: Aroon ties, warm-up and invalid data
- **WHEN** the window has no complete history or includes a non-finite high/low or high below low
- **THEN** both outputs are null; when a high/low ties within a valid window, bars-since-extreme is measured from the latest matching bar; later valid windows recover

### Requirement: Aroon pane and reference guides
Aroon Up and Down SHALL render as two lines in a separate pane with a fixed 0–100 scale and horizontal guides at 30 and 70; the pane SHALL share the chart's horizontal time view.

#### Scenario: Aroon separate pane
- **WHEN** Aroon Indicator is added
- **THEN** Up and Down lines appear in a separate synchronized pane with 0, 30, 70 and 100 scale references
