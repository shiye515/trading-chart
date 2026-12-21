# Spec Delta

## MODIFIED Requirements

### Requirement: 样式菜单和受控选择
顶栏样式按钮 SHALL 显示当前图标与可访问名称，使用统一键盘菜单和单选语义，依次提供 `bars`、`candles`、`hollowCandles`、`hlcBars`、`line`、`lineWithMarkers`、`stepLine`、`area`、`hlcArea`、`baseline`、`columns`、`highLow`、`heikinAshi`、`lineBreak`、`renko`、`kagi`、`pointAndFigure`、`range`。导出对应联合类型 `ChartStyle`。`chartStyle` 优先于仅初始化使用的 `defaultChartStyle`。选择后关闭菜单并调用可选的 `onChartStyleChange`，受控时等待属性更新。

#### Scenario: 默认和外部数据
- **WHEN** 使用外部数据打开样式菜单且未指定样式
- **THEN** 18 项中只有普通蜡烛选中，焦点位于该项

#### Scenario: 键盘切换
- **WHEN** 初始样式为 `line`，打开菜单后按向下键和回车
- **THEN** 切换到 `lineWithMarkers`，按钮和绘图区名称反映新样式，焦点回到按钮

#### Scenario: 受控模式
- **WHEN** `chartStyle` 为 `bars` 时选择 `area`
- **THEN** 回调收到 `area` 一次，属性更新前仍展示 `bars`

#### Scenario: 选择 Renko 样式
- **WHEN** 在样式菜单选择 `renko`
- **THEN** 菜单关闭、图表绘制 Renko 砖块，样式按钮显示 Renko 且后续布局可保存该样式

#### Scenario: 选择 Kagi 样式
- **WHEN** 在样式菜单选择 `kagi`
- **THEN** 图表绘制 Kagi 走势，样式按钮显示 Kagi 且后续布局可保存该样式

#### Scenario: 选择 Point & Figure 样式
- **WHEN** 在样式菜单选择 `pointAndFigure`
- **THEN** 图表绘制 X/O 列，样式按钮显示 Point & Figure 且后续布局可保存该样式

#### Scenario: 选择 Range 样式
- **WHEN** 在样式菜单选择 `range`
- **THEN** 图表绘制 Range bars，样式按钮显示 Range 且后续布局可保存该样式

## ADDED Requirements

### Requirement: Range bar size option
`TradingChart` SHALL accept optional `rangeBarSizePercent`. The value SHALL be finite and in 0.1–50, defaulting to 1.0; invalid values SHALL use the default. The fixed span SHALL equal the absolute first valid close multiplied by the configured percentage.

#### Scenario: 使用默认 Range span
- **WHEN** `chartStyle` 为 `range` 且未指定 `rangeBarSizePercent`
- **THEN** Range 使用首个有效收盘价 1% 的固定 span

#### Scenario: 处理无效 span
- **WHEN** `rangeBarSizePercent` 不是有限数值或超出 0.1–50
- **THEN** Range 使用 1% 默认值

#### Scenario: 无有效正 span
- **WHEN** 首个有效收盘价为零或计算出的 span 非正数或非有限值
- **THEN** 不生成无效 Range bars 或价格几何

### Requirement: Range bar construction
Range SHALL 根据有效源收盘价按固定 span grid 生成无影线 bars。每次从上一个生成收盘价跨过完整 span SHALL 生成一根 Range bar，open/close 为相邻 grid level，high/low 等于两端。一个 source close 跨过多个 span SHALL 逐个生成 bars；反向 move 不需额外 reversal boxes。不得推断源 OHLC bar 内的 high/low 顺序。

#### Scenario: 单个 source close 生成多根 Range bars
- **WHEN** 一个 source close 从上一个生成收盘价跨过多个完整 span
- **THEN** 每个完整 span 均按移动方向生成一根 Range bar

#### Scenario: 单个 span 后立即反向
- **WHEN** source close 相对上一个生成收盘价反向移动一个完整 span
- **THEN** 下一根 Range bar 从该 close 起点向反方向移动一个 span

#### Scenario: 未跨完整 span
- **WHEN** source close 的变动小于一个完整 span
- **THEN** 不生成 Range bar，阈值参考仍为上一个生成收盘价

### Requirement: Range time, volume and indicator alignment
Range bars SHALL 具有唯一递增的 UTC 时间；同一 source bar 生成多根时，时间位于前一 source time 之后并递增，最后一根保留该 source time。未生成 Range bar 的源时间槽 SHALL 不绘制 Range bar，其 volume SHALL 累积到后续生成 bars。累计 source volume SHALL 在生成 bars 间分配且只计数一次；指标仍使用原始 source OHLCV。

#### Scenario: 多 span move 保留时间并分配 volume
- **WHEN** 一个 source close 跨过多个 span，且此前有未生成 Range bar 的源时间槽
- **THEN** 生成 bars 时间唯一递增，最后一根保留源时间，累计 volume 在生成 bars 间只分配一次

#### Scenario: 指标继续使用源数据
- **WHEN** 选择 Range 样式或 crosshair 移动到生成的 Range bar
- **THEN** 指标输入仍是原始 source OHLCV，bar 交互映射到对应源时间
