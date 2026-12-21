# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig`、`IndicatorCalculationContext` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。指标定义的 `calculate` SHALL 接受可选计算上下文，可提供交易所时区、session 描述、session mode 和 chart interval duration。省略定义时注册三十九种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、Hull Moving Average、Kaufman's Adaptive Moving Average、RSI、True Strength Index、Chande Momentum Oscillator、Choppiness Index、Bollinger %B、Bollinger Bandwidth、MACD、Percentage Price Oscillator、TRIX、Awesome Oscillator、Chaikin Oscillator、Chaikin Money Flow、Bollinger Bands、Volume、Stochastic Oscillator、Stochastic RSI、Ultimate Oscillator、Aroon Indicator、Average True Range、Average Directional Index、Vortex Indicator、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Price Volume Trend、Parabolic SAR、Keltner Channels、Williams %R、Donchian Channels、Supertrend、Accumulation/Distribution Line、Volume Weighted Moving Average、VWAP 和 Elder's Force Index 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

### Requirement: Stochastic RSI calculation
Stochastic RSI SHALL 默认 RSI 长度 14、Stochastic 长度 14、%K 平滑 3、%D 平滑 3。先对收盘价计算 Wilder RSI，再将每个 RSI 值映射到最近 stochastic 窗口的 0–100 区间，随后依次平滑得到 %K 与 %D；RSI 窗口区间为零时 raw %K SHALL 为 50。

#### Scenario: Stochastic RSI 公式和预热
- **WHEN** RSI 窗口、stochastic 窗口及两段平滑均已具备完整有效值
- **THEN** %K 与 %D 按时间对齐输出且始终在 0 到 100 之间，预热不足的输出为空

#### Scenario: 平坦 RSI 窗口
- **WHEN** stochastic 窗口中的 RSI 值全部相同
- **THEN** raw %K 为 50，并在平滑窗口预热完成后使 %K 与 %D 为 50

#### Scenario: 无效收盘后的恢复
- **WHEN** 收盘价无效后恢复为有效序列
- **THEN** RSI、raw %K、%K 与 %D 依赖各自完整窗口重新预热后才输出

#### Scenario: Stochastic RSI 数值安全
- **WHEN** RSI 区间、归一化或平滑产生非有限中间值
- **THEN** 对应输出为空，其余时间点继续输出有限且对齐的值

### Requirement: Stochastic RSI pane and references
Stochastic RSI SHALL render %K and %D as lines in a separate pane with a fixed 0–100 scale and 20/80 reference levels.

#### Scenario: Stochastic RSI pane
- **WHEN** 添加 Stochastic RSI
- **THEN** %K 与 %D 显示在独立同步副图，数值轴固定为 0–100 并显示 20/80 参考线
