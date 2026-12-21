# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig`、`IndicatorCalculationContext` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。指标定义的 `calculate` SHALL 接受可选计算上下文，可提供交易所时区、session 描述、session mode 和 chart interval duration。省略定义时注册三十八种内置指标。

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
VWAP SHALL 将典型价格 `(high + low + close) / 3` 按成交量累计加权。若提供有效的分段 session 和 interval duration，VWAP SHALL 在首个包含当日首个 session 开盘时刻的 chart bar 重置；若 session 缺失、无效、为 `24x7` 或 session mode 为 extended，则 SHALL 按交易所本地日期重置。指标 SHALL 使用上下文时区；未提供或无效时使用 UTC。

#### Scenario: VWAP 公式和日界重置
- **WHEN** 同一交易所本地日期中出现有效正成交量 bar，随后进入新本地日期，且没有有效分段 session 或 session mode 为 extended
- **THEN** VWAP 输出累计 `sum(typical price × volume) / sum(volume)`，并在新日期重新累计

#### Scenario: VWAP regular session 开盘重置
- **WHEN** session 为 `0930-1600:23456` 且一个 1h chart bar 从当地 09:00 开始并覆盖 09:30 开盘
- **THEN** VWAP 在该 09:00 bar 重置一次，后续 10:00 bar 继续累计

#### Scenario: VWAP extended session 开盘重置
- **WHEN** Extended mode 的 `extendedSession` 为 `0400-2000:23456` 且一个 1h chart bar 包含当地 04:00 开盘
- **THEN** VWAP 在该 bar 重置一次并按扩展时段的有效成交量累计

#### Scenario: VWAP 交易时区和夏令时
- **WHEN** regular session 开盘时刻在交易所时区遇到夏令时切换
- **THEN** VWAP 按当地 session 开盘重置，UTC 开盘时刻随偏移变化

#### Scenario: VWAP 无效 bar 和零成交量
- **WHEN** OHLC 或成交量无效，或成交量为零
- **THEN** 无效 bar 输出 null 且不改变累计值；零成交量 bar 在已有 VWAP 时输出当前值，否则输出 null

#### Scenario: VWAP 溢出后恢复
- **WHEN** 加权价格、累计值或 VWAP 变为非有限数
- **THEN** 当前 session 剩余 bar 输出 null；下一个 session 重置后有效 bar 可重新产生 VWAP，fallback 模式则在下一本地日期恢复
