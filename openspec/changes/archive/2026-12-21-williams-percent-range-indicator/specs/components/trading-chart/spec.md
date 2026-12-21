# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册十五种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Bollinger Bands、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR、Keltner Channels 和 Williams %R 的唯一 id、名称及副图或叠加分类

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

### Requirement: Williams %R calculation
Williams %R SHALL 默认使用 14-bar lookback，并根据当前 close 在滚动最高 high 与最低 low 之间的位置计算为 `-100 * (highestHigh - close) / (highestHigh - lowestLow)`。

#### Scenario: Williams %R formula and bounds
- **WHEN** lookback 窗口包含完整有效 OHLC bars 且最高价高于最低价
- **THEN** 输出范围为 -100 到 0，当前 close 位于最高价时输出 0，位于最低价时输出 -100

#### Scenario: Williams %R warm-up, flat range and invalid data
- **WHEN** 窗口不足、窗口最高价等于最低价，或必要 OHLC 无效
- **THEN** 窗口不足或无效时输出空值并在连续有效 bars 满足周期后恢复；平坦窗口输出 -50

### Requirement: Williams %R pane and reference levels
Williams %R SHALL 在独立副图使用固定 -100 到 0 的数值轴，并在 -80 与 -20 绘制参考线；副图 SHALL 与价格主图共享横向视野。

#### Scenario: Williams %R pane
- **WHEN** 添加 Williams %R
- **THEN** 显示独立曲线副图，纵轴范围为 -100 至 0，并绘制 -80 与 -20 参考线
