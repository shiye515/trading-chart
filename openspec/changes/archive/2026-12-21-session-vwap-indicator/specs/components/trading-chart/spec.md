# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig`、`IndicatorCalculationContext` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。指标定义的 `calculate` SHALL 接受可选的 calculation context，其中可提供交易所时区。省略定义时注册三十八种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Awesome Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Vortex Indicator、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average、VWAP 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

### Requirement: Session VWAP calculation
VWAP SHALL 将典型价格 `(high + low + close) / 3` 按成交量累计加权，并在交易所本地日期变化时重置。指标 SHALL 使用可选计算上下文中的时区；未提供或时区无效时使用 UTC。

#### Scenario: VWAP 公式和日界重置
- **WHEN** 同一交易所本地日期中出现有效正成交量 bar，随后进入新本地日期
- **THEN** VWAP 输出累计 `sum(typical price × volume) / sum(volume)`，并在新日期重新累计

#### Scenario: VWAP 无效 bar 和零成交量
- **WHEN** OHLC 或成交量无效，或成交量为零
- **THEN** 无效 bar 输出 null 且不改变累计值；零成交量 bar 在已有 VWAP 时输出当前值，否则输出 null

#### Scenario: VWAP 溢出后恢复
- **WHEN** 加权价格、累计值或 VWAP 变为非有限数
- **THEN** 当前本地日期剩余 bar 输出 null，下一个交易所本地日期重置后有效 bar 可重新产生 VWAP

### Requirement: VWAP price overlay
VWAP SHALL 作为折线叠加在价格窗格，使用共享价格轴并与蜡烛的时间位置对齐。

#### Scenario: VWAP 价格叠加
- **WHEN** 添加 VWAP
- **THEN** 价格序列上显示按本地日期重置的 VWAP 折线，不新增独立窗格
