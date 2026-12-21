# Spec Delta

## ADDED Requirements

### Requirement: Configure Visible Range Volume Profile
The built-in `Volume Profile, Visible Range` SHALL be an overlay study with `Rows` defaulting to 24 (valid range 8–100) and `Value Area` defaulting to 70 percent (valid range 1–100). It SHALL use raw primary OHLCV bars whose times lie in the current visible chart range, regardless of transformed candle style. Changes to the viewport or input values SHALL recompute the profile without changing the viewport.

#### Scenario: Default and edited profile inputs
- **WHEN** the study is added or its inputs are edited
- **THEN** it uses 24 rows and 70 percent by default and recomputes with the selected valid values

#### Scenario: Use visible raw primary bars
- **WHEN** the user pans, zooms, changes chart style or receives new data
- **THEN** the profile is recalculated from raw primary bars in the current visible time range without moving that range

### Requirement: Distribute visible bar volume across price rows
The profile SHALL divide the minimum visible bar low to maximum visible bar high into the configured number of equal-height price rows. For each valid primary bar, its volume SHALL be distributed uniformly across rows intersecting its low/high interval; a zero-height interval SHALL assign the full volume to its containing row. Up/down volume SHALL be classified by whether close is at or above open. Bars with invalid OHLCV SHALL not contribute.

#### Scenario: Allocate a bar across rows
- **WHEN** a valid visible bar spans multiple price rows
- **THEN** its volume is shared uniformly across the intersected rows and classified by its close direction

#### Scenario: Handle flat and invalid bars
- **WHEN** a visible bar has equal high and low, or has invalid price/volume data
- **THEN** a flat bar contributes all volume to one row and an invalid bar contributes no volume

### Requirement: Identify the point of control and value area
The POC SHALL be the row with the greatest total volume; ties SHALL select the lower-priced row. The value area SHALL start at the POC and add the adjacent row with greater total volume until the configured percentage of total profile volume is reached; ties SHALL select the lower-priced adjacent row first. The profile SHALL expose the POC and value-area top/bottom prices for display.

#### Scenario: Build value area around the POC
- **WHEN** profile rows contain visible volume
- **THEN** POC is the maximum-volume row and adjacent rows are added by the defined rule until the target volume percentage is met

#### Scenario: Empty visible volume
- **WHEN** visible bars have no valid positive volume
- **THEN** no POC or value-area boundaries are displayed and the chart remains usable

### Requirement: Render a right-anchored visible volume profile
The profile SHALL render in the price plot, anchored to its right edge and using the chart's existing price mapping. Each row SHALL show total volume with up/down portions in the corresponding theme colors. The POC row and value-area boundaries SHALL be visually distinguishable. Rendering SHALL be clipped to the plot, SHALL NOT affect the price scale or time viewport, and SHALL update with the visible range.

#### Scenario: Show profile rows and key levels
- **WHEN** a non-empty visible profile is active
- **THEN** horizontal volume rows appear at their price bins with distinguishable up/down portions, POC and value-area boundaries

#### Scenario: Clip the profile to the plot
- **WHEN** the profile width or price rows extend beyond the plot edges
- **THEN** drawing is clipped and no chart bars or axis ranges are added or moved

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig`、`IndicatorCalculationContext` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。指标定义的 `calculate` SHALL 接受可选计算上下文，可提供交易所时区、session 描述、session mode 和 chart interval duration。省略定义时注册四十三种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、Volume Weighted Moving Average、VWAP、Pivot Points Standard、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Ultimate Oscillator、MACD、Percentage Price Oscillator、TRIX、Awesome Oscillator、Chaikin Oscillator、Chaikin Volatility、Chaikin Money Flow、Bollinger Bands、Bollinger %B、Bollinger Bandwidth、Donchian Channels、Ichimoku Cloud、Volume Profile, Visible Range、Volume、Stochastic Oscillator、Stochastic RSI、Williams %R、Aroon Indicator、Average True Range、Average Directional Index、Vortex Indicator、Supertrend、Keltner Channels、Commodity Channel Index、Rate of Change、Elder's Force Index、Money Flow Index、On-Balance Volume、Price Volume Trend、Accumulation/Distribution Line 和 Parabolic SAR 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能
