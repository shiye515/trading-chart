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

### Requirement: Kagi 反转阈值选项
`TradingChart` SHALL accept optional `kagiReversalPercent`，有效范围为 0.1–50；未提供或值无效时 SHALL 使用 1.0%。反转距离 SHALL 等于当前摆动极值收盘价绝对值的该百分比。该阈值只在 `chartStyle` 为 `kagi` 时生效。

#### Scenario: 使用 Kagi 默认反转阈值
- **WHEN** `chartStyle` 为 `kagi` 且未提供有效 `kagiReversalPercent`
- **THEN** 反转阈值为 1.0%

#### Scenario: 使用配置的 Kagi 反转阈值
- **WHEN** `kagiReversalPercent` 为范围内的有限数值
- **THEN** Kagi 走势按该百分比确认反向变动

### Requirement: Kagi 走势构造与源时间对齐
Kagi SHALL 仅根据有效源收盘价跟踪方向和摆动极值。上涨腿收盘价创新高时延伸；收盘价从极值回撤达到反转阈值时转为下跌腿，反向对称。路径 SHALL 由沿价格方向的竖直腿与以转向源时间定位的水平连接构成；上涨腿突破前一摆动高点时切换为粗线，下降腿跌破前一摆动低点时切换为细线。无效收盘价不得改变摆动状态；源 bar 时间槽 SHALL 保持可用于时间轴和交互对齐。

#### Scenario: Kagi 趋势延伸与阈值反转
- **WHEN** 收盘价延伸当前趋势，或从当前极值反向移动达到配置阈值
- **THEN** 当前腿更新或在确认转向的源 bar 时间开始相反方向的 Kagi 腿

#### Scenario: Kagi Yang/Yin 线宽切换
- **WHEN** 上涨腿突破前一摆动高点或下降腿跌破前一摆动低点
- **THEN** Kagi 线分别切换为粗线或细线

#### Scenario: Kagi 保留源数据与交互时间
- **WHEN** 切换为 Kagi、移动 crosshair 或切换指标
- **THEN** Kagi 走势按源时间对齐，源 OHLCV、Datafeed 请求和指标计算输入保持不变
