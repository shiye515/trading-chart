# Spec Delta

## MODIFIED Requirements

### Requirement: 指标定义与配置 API
包根 SHALL 导出 `IndicatorDefinition`、`IndicatorInput`、`IndicatorPlot`、`IndicatorPoint`、`IndicatorConfig` 和指标模板存储相关类型。图表 SHALL 接受 `indicatorDefinitions`、`indicators`、`defaultIndicators`、`onIndicatorsChange` 与可选的 `indicatorTemplateStorage` 属性；省略模板存储时使用浏览器 localStorage，传入 `null` 时禁用，传入适配器时使用该适配器。省略定义时注册十四种内置指标。

#### Scenario: 内置定义
- **WHEN** 以默认属性打开 Indicators
- **THEN** 选择器列出 SMA、EMA、RSI、MACD、Bollinger Bands、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index、On-Balance Volume、Parabolic SAR 和 Keltner Channels 的唯一 id、名称及副图或叠加分类

#### Scenario: 自定义定义
- **WHEN** 注册一个定义唯一 id、输入参数和 calculate 的自定义指标
- **THEN** 选择器列出该项，并按其输出定义显示图形

#### Scenario: 非法定义
- **WHEN** 注册重复 id、缺少输出 plot 或无法计算的定义
- **THEN** 无效定义不显示于选择器，不阻止其他合法定义使用

#### Scenario: 模板存储选择
- **WHEN** 省略 `indicatorTemplateStorage`、传入自定义适配器或传入 `null`
- **THEN** 分别使用浏览器 localStorage、自定义适配器或禁用模板功能

### Requirement: 内置指标计算
内置 SMA/EMA 默认长度为 9，RSI 为 14，MACD 为 12/26/9，Bollinger Bands 为 20/2，Volume 无输入参数；Stochastic Oscillator 的 lookback、%K smoothing 与 %D smoothing 默认分别为 14、3、3；Average True Range 默认周期为 14；Commodity Channel Index 默认 period 为 20；Rate of Change 默认 period 为 12；Money Flow Index 默认 period 为 14；On-Balance Volume 无输入参数；Parabolic SAR 默认 acceleration step/max 分别为 0.02/0.2；Keltner Channels 默认 EMA length、ATR length 和 multiplier 分别为 20、10、2。SMA 使用收盘简单平均；EMA 以首个完整周期 SMA 为种子并使用 `2/(n+1)`；RSI 与 ATR 使用 Wilder 平滑；MACD 使用快慢 EMA 差及信号 EMA；布林带使用周期均值和总体标准差；Volume 输出原始成交量并按源 K 线涨跌分列；Stochastic 使用滚动最高/最低计算并平滑 %K/%D；ATR 按高低区间和前收盘差计算 True Range；CCI 使用 Typical Price 和均值偏差按 0.015 归一化；ROC 计算滞后收盘价的百分比变化；MFI 根据 Typical Price 方向分类成交量资金流；OBV 按收盘方向累计成交量；Parabolic SAR 使用 AF 跟踪趋势极值并在价格穿越时反转；Keltner 中心线为 EMA(close)，上下轨为中心线分别加/减 multiplier 倍 Wilder ATR。预热不足或必要源值无效时 SHALL 返回空值；平坦 Stochastic raw %K SHALL 为 50，零偏差 CCI SHALL 为 0，零总资金流 MFI SHALL 为 50。输出时间顺序与输入一一对应，不修改输入。

#### Scenario: 预热和数值稳定
- **WHEN** 以不足 26 根数据计算 MACD，且以恒定收盘价计算 RSI
- **THEN** 未预热的值为空，RSI 在变动为零时为 50，所有有限结果均不为无穷值

#### Scenario: 直播修订
- **WHEN** 同一时间的最新 K 线被 feed 修订
- **THEN** 受影响的指标数值随当前 OHLCV 重算，不新增重复时间点

#### Scenario: Volume direction and source values
- **WHEN** 计算上涨、下跌或平收的 K 线 Volume
- **THEN** 完整成交量只出现在相应方向的 histogram 列；平收归为上涨色，原始成交量数值不被归一化

#### Scenario: Stochastic warm-up and flat range
- **WHEN** 计算窗口不足、包含无效 OHLC，或窗口最高价等于最低价
- **THEN** 前两种情况的输出为空；平坦区间的 raw %K 为 50，后续平滑按各自周期正常预热

#### Scenario: Stochastic bounded values
- **WHEN** 计算有效 Stochastic Oscillator 窗口
- **THEN** %K 与 %D 均在 0 到 100 之间，并使用最近的有效 bars 计算

#### Scenario: ATR True Range and warm-up
- **WHEN** 计算 ATR 窗口内的有效 OHLC 数据
- **THEN** True Range 为 `max(high-low, abs(high-previousClose), abs(low-previousClose))`；第一根 bar 使用 `high-low`，首个 ATR 是 period 个有效 TR 的算术平均，后续使用 Wilder recurrence；预热期间输出为空

#### Scenario: ATR invalid data and recovery
- **WHEN** True Range 窗口中出现无效 OHLC，随后又有连续有效数据
- **THEN** 无效区间输出为空并重置预热；达到完整 period 后重新输出有限、非负 ATR

#### Scenario: CCI formula and warm-up
- **WHEN** 计算连续 period 根有效 OHLC bars
- **THEN** 每根 bar 的 Typical Price 为 `(high+low+close)/3`；CCI 为 `(Typical Price - period SMA) / (0.015 * meanDeviation)`，其中 meanDeviation 是该窗口 Typical Price 相对其 SMA 的平均绝对偏差；首个有效值在完整窗口结束时输出

#### Scenario: CCI flat or invalid window
- **WHEN** CCI 窗口的 meanDeviation 为零，或窗口中包含无效 OHLC
- **THEN** 零偏差时输出 0；无效窗口及其后未重新预热的窗口输出空值，连续有效 bars 达到完整周期后恢复

#### Scenario: ROC formula and warm-up
- **WHEN** 计算 period 根之前与当前收盘价均为有限非零基数的 bar
- **THEN** 输出 `100 * (currentClose - previousClose) / previousClose`，前 period 根输出为空

#### Scenario: ROC invalid and zero reference close
- **WHEN** 当前收盘价或 period 根之前的收盘价无效，或 reference close 为 0
- **THEN** 当前 ROC 输出为空，其它有效 bar 仍独立计算

#### Scenario: MFI classification and warm-up
- **WHEN** 计算连续 period 个有效资金流变化
- **THEN** Typical Price 上升时资金流计为正、下降时计为负、相同时不计入任一方向；完整 period 后使用正负资金流和计算 0–100 的 MFI

#### Scenario: MFI invalid data and neutral flow
- **WHEN** OHLC 或成交量无效，或窗口中正负资金流和均为零
- **THEN** 无效 bar 输出为空并重置预热；两类资金流均为零时输出 50，连续有效流恢复后重新计算

#### Scenario: OBV direction and initial value
- **WHEN** 计算连续有效收盘价与成交量
- **THEN** 首个有效 OBV 为 0；收盘上涨时增加当前成交量，收盘下跌时减少当前成交量，平收时保持累积值

#### Scenario: OBV invalid data and recovery
- **WHEN** 收盘价或成交量无效，随后又有有效 bar
- **THEN** 无效 bar 的输出为空且不改变当前累积值；下一根有效 bar 显示未改变的累积值并重新建立比较收盘价

#### Scenario: Parabolic SAR initialization and reversal
- **WHEN** 有两个连续有效的 OHLC bars 后价格继续沿当前趋势发展，或穿越当前 SAR
- **THEN** 初始趋势由前两根 close 决定，uptrend 初始 SAR 为首根 low、downtrend 初始 SAR 为首根 high；后续 SAR 朝趋势极值按 AF 加速并受前两根相反极值约束，价格穿越 SAR 时以先前极值反转并将 AF 重置为 step

#### Scenario: Parabolic SAR invalid data and settings
- **WHEN** 参数 step/max 或 high/low/close 无效，或中途出现无效 OHLC
- **THEN** 参数保持在允许范围且 max 不低于 step；无效 bar 输出为空并重置趋势，两个连续有效 bars 后重新初始化

#### Scenario: Keltner Channels calculation and warm-up
- **WHEN** EMA(close) 与 Wilder ATR 在同一 bar 都有有效值
- **THEN** center 为 EMA(close)，upper 为 center + multiplier × ATR，lower 为 center - multiplier × ATR；任一输入未预热或无效时三条线均为空

#### Scenario: Keltner Channels input ranges
- **WHEN** 配置 EMA length、ATR length 或 multiplier
- **THEN** 两个 length 保持为有效正整数，multiplier 为有限正值，三条输出保持时间对齐

### Requirement: 指标叠加与副图布局
SMA、EMA、Bollinger Bands、Parabolic SAR 与 Keltner Channels SHALL 叠加于价格主图并使用主图统一的价格映射。RSI、MACD、Volume、Stochastic Oscillator、Average True Range、Commodity Channel Index、Rate of Change、Money Flow Index 与 On-Balance Volume SHALL 各自拥有独立副图和自动数值轴；Stochastic Oscillator 与 MFI SHALL 显示 0–100 范围及 20/80 参考线；ATR 数值轴 SHALL 不低于零；CCI 数值轴 SHALL 至少覆盖 -100 至 100，并显示 -100 和 100 参考线；ROC 与 OBV 数值轴 SHALL 包含零并绘制零基线。Volume SHALL 以从零基线延伸的直方图显示，按源 OHLC 收盘方向区分上涨色和下跌色。所有窗格共享横向时间视野、周期切换与十字光标时间位置。副图 SHALL 可见且仅在存在对应实例时占用空间。

#### Scenario: 主图叠加
- **WHEN** 添加 EMA 与 Bollinger Bands
- **THEN** 两个指标绘制于价格窗格内且不覆盖蜡烛和成交量的视觉层级

#### Scenario: 多个副图
- **WHEN** 同时添加 RSI 和 MACD
- **THEN** 显示两个纵向堆叠的副图，每个窗格具有自己的数值刻度和图例

#### Scenario: 横向联动
- **WHEN** 平移、缩放或切换周期
- **THEN** 所有副图与价格主图显示相同时间范围

#### Scenario: Volume histogram pane
- **WHEN** 添加 Volume 指标
- **THEN** 显示独立成交量刻度的副图；上涨和平收柱使用上涨色，下跌柱使用下跌色，主图原有成交量叠加保持不变

#### Scenario: Stochastic pane and reference levels
- **WHEN** 添加 Stochastic Oscillator
- **THEN** 单独显示具有 0、20、80、100 参考刻度的副图，%K 与 %D 线随公共时间轴联动

#### Scenario: ATR separate pane
- **WHEN** 添加 Average True Range
- **THEN** 显示独立自动数值轴的 ATR 线副图，并与其它副图共享横向视野

#### Scenario: CCI pane and reference levels
- **WHEN** 添加 Commodity Channel Index
- **THEN** 显示独立 CCI 线副图，数值轴涵盖 -100 至 100，并绘制 -100 和 100 参考线

#### Scenario: ROC pane and zero baseline
- **WHEN** 添加 Rate of Change
- **THEN** 显示独立 ROC 线副图，数值轴包含零，零线分隔正向与负向百分比变化

#### Scenario: MFI pane and reference levels
- **WHEN** 添加 Money Flow Index
- **THEN** 显示独立的 0–100 MFI 线副图，并绘制 20 和 80 参考线

#### Scenario: OBV separate pane and zero baseline
- **WHEN** 添加 On-Balance Volume
- **THEN** 显示独立累计成交量线副图和零基线，与其它窗格共享横向视野

#### Scenario: Parabolic SAR price overlay
- **WHEN** 添加 Parabolic SAR
- **THEN** SAR line overlays the price plot using the price scale and remains aligned with candle time positions

#### Scenario: Keltner Channels price overlay
- **WHEN** 添加 Keltner Channels
- **THEN** EMA center 与 upper/lower ATR bands 显示在价格主图，与蜡烛共用价格轴
