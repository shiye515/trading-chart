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

### Requirement: Point & Figure box size and reversal options
`TradingChart` SHALL accept optional `pointAndFigureBoxSizePercent` and `pointAndFigureReversalBoxes`. Box-size percent SHALL be a finite value from 0.1 to 50, default 1.0; reversal boxes SHALL be an integer from 2 to 10, default 3. Invalid values SHALL use their defaults. The box size SHALL be fixed for the series and equal the absolute first valid close multiplied by the box-size percent.

#### Scenario: Use default Point & Figure parameters
- **WHEN** `chartStyle` is `pointAndFigure` and both parameters are omitted
- **THEN** the series uses a 1% box size and three-box reversal

#### Scenario: Normalize invalid Point & Figure parameters
- **WHEN** either parameter is non-finite or outside its supported range
- **THEN** only that parameter falls back to its default

#### Scenario: No positive box size
- **WHEN** the first valid close is zero or the calculated box size is not positive and finite
- **THEN** no invalid Point & Figure columns or price geometry are produced

### Requirement: Point & Figure X/O column growth
Point & Figure SHALL derive columns from valid source closes on a box grid anchored at the first valid close. A rising X column SHALL add one X for each complete box crossed upward; a falling O column SHALL add one O for each complete box crossed downward.

#### Scenario: Extend a rising X column
- **WHEN** a source close crosses multiple complete boxes above the current X-column high
- **THEN** one X is added at every crossed box level in the current column

#### Scenario: Extend a falling O column
- **WHEN** a source close crosses multiple complete boxes below the current O-column low
- **THEN** one O is added at every crossed box level in the current column

### Requirement: Point & Figure reversal columns
Point & Figure SHALL start an opposite column only after the close reverses by the configured number of boxes. The new column SHALL begin one box beyond the prior column extreme and continue through all complete boxes reached by that close.

#### Scenario: Reverse an X column to O
- **WHEN** a source close moves down by at least the configured reversal-box count from the X-column high
- **THEN** a new O column begins one box below the prior high and continues down through complete boxes reached by the close

#### Scenario: Reverse an O column to X
- **WHEN** a source close moves up by at least the configured reversal-box count from the O-column low
- **THEN** a new X column begins one box above the prior low and continues up through complete boxes reached by the close

### Requirement: Point & Figure source-close decisions
Point & Figure SHALL make box and reversal decisions from source closes only and SHALL NOT infer the order of intrabar high/low movements. A source close that does not cross a complete box threshold SHALL NOT add a box or change the current column.

#### Scenario: Ignore source bars without a complete box
- **WHEN** a source close does not cross a complete box threshold
- **THEN** no X/O mark is added and the current column direction remains unchanged

### Requirement: Point & Figure rendering and source alignment
Point & Figure SHALL render each X/O box in an evenly spaced column slot. Each column SHALL retain the UTC time of the source bar that last added a box; crosshair and callbacks SHALL map a selected column to its underlying source bar. Source volume SHALL accumulate into the active column and be counted once; indicator calculation SHALL continue to use the original source OHLCV.

#### Scenario: Render X/O columns with source-time mapping
- **WHEN** the chart displays one rising and one falling Point & Figure column
- **THEN** X and O marks occupy separate equal-width columns and each column maps to its source-bar time

#### Scenario: Preserve source volume and indicators
- **WHEN** Point & Figure combines several source bars into a column
- **THEN** column volume includes each source bar once and indicator inputs remain unchanged source OHLCV
