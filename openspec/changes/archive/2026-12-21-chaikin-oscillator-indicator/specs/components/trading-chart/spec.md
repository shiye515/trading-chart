# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册十七种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Bollinger Bands、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels、Williams %R、Accumulation/Distribution Line 和 Chaikin Oscillator 的唯一 id、名称及副图或叠加分类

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

### Requirement: Chaikin Oscillator calculation
Chaikin Oscillator SHALL 默认使用 3-bar fast EMA 与 10-bar slow EMA，分别作用于 Accumulation/Distribution Line，并输出 fast EMA 减 slow EMA。两个 EMA 均以完整 SMA 作为 seed。

#### Scenario: Chaikin Oscillator formula and warm-up
- **WHEN** ADL 的 fast 与 slow EMA 都预热有效
- **THEN** 输出 `EMA(ADL, fast) - EMA(ADL, slow)`；预热不足时输出空值

#### Scenario: Chaikin Oscillator invalid data and recovery
- **WHEN** ADL 输入有无效 bar，随后恢复有效
- **THEN** 两个 EMA 都重置并各自重新预热；只在两者同时有有效值时输出差值，结果为有限值

## MODIFIED Requirements

### Requirement: Chaikin Oscillator pane and zero baseline
Chaikin Oscillator SHALL 在独立副图显示单线，数值轴 SHALL 包含零并绘制零基线；副图 SHALL 与价格主图共享横向视野。

#### Scenario: Chaikin Oscillator zero baseline pane
- **WHEN** 添加 Chaikin Oscillator
- **THEN** 显示独立的 signed oscillator 线副图，其轴包含零并绘制零基线
