# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig`、`IndicatorCalculationContext` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。指标定义的 `calculate` SHALL 接受可选计算上下文，可提供交易所时区、session 描述、session mode 和 chart interval duration。省略定义时注册四十种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Awesome Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Stochastic RSI、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Vortex Indicator、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average、VWAP、Pivot Points Standard 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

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

### Requirement: Pivot Points Standard calculation
Pivot Points Standard SHALL 使用当前数据中前一个非空 exchange-local calendar day 的有效 OHLC 聚合计算下一日的 P、R1–R3 与 S1–S3；exchange timezone 来自计算上下文，缺失或无效时使用 UTC。当前日所有 bar SHALL 输出相同的七个值；第一个数据日因缺少前一日数据输出空值。

#### Scenario: Pivot Points Standard formula
- **WHEN** 前一数据日的最高价为 H、最低价为 L、收盘价为 C
- **THEN** P=`(H+L+C)/3`、R1=`2P-L`、S1=`2P-H`、R2=`P+(H-L)`、S2=`P-(H-L)`、R3=`H+2(P-L)`、S3=`L-2(H-P)`，并从下一 exchange-local date 的第一根 bar 开始对齐输出

#### Scenario: Pivot Points Standard day grouping
- **WHEN** 相同 UTC source bars 在不同时区下跨越不同的本地日期边界
- **THEN** pivots 按 calculation context 的 exchange timezone 分组，显示时区变化不改变计算

#### Scenario: Pivot Points Standard warm-up and invalid bars
- **WHEN** 没有前一数据日，或前一日某 bar 的 HLC 无效
- **THEN** 首个数据日输出空值；无效 HLC 不参与日高低收聚合，只有至少一个有效 HLC 的前一日才生成 pivots

#### Scenario: Pivot Points Standard numeric safety
- **WHEN** 聚合或任一 pivot 公式产生非有限结果
- **THEN** 当日七个输出均为空，其余有效日期的 finite pivots 保持可用

### Requirement: Pivot Points Standard overlay
Pivot Points Standard SHALL render P、R1–R3 与 S1–S3 as seven horizontal lines over the price pane, aligned to source bar times and using the shared price scale. It SHALL have no inputs.

#### Scenario: Pivot Points Standard price overlay
- **WHEN** 添加 Pivot Points Standard 且前一数据日有效
- **THEN** 七条当日 levels 显示在价格主图且不占用独立副图，当前 price scale 改变时保持价格对齐
