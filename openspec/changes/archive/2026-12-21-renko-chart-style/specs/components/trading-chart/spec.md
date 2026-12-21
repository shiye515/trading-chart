# Spec Delta

## MODIFIED Requirements

### Requirement: 样式菜单和受控选择
顶栏样式按钮 SHALL 显示当前图标与可访问名称，使用统一键盘菜单和单选语义，依次提供 `bars`、`candles`、`hollowCandles`、`hlcBars`、`line`、`lineWithMarkers`、`stepLine`、`area`、`hlcArea`、`baseline`、`columns`、`highLow`、`heikinAshi`、`lineBreak`、`renko`。导出对应联合类型 `ChartStyle`。`chartStyle` 优先于仅初始化使用的 `defaultChartStyle`。选择后关闭菜单并调用可选的 `onChartStyleChange`，受控时等待属性更新。

#### Scenario: 默认和外部数据
- **WHEN** 使用外部数据打开样式菜单且未指定样式
- **THEN** 15 项中只有普通蜡烛选中，焦点位于该项

#### Scenario: 键盘切换
- **WHEN** 初始样式为 `line`，打开菜单后按向下键和回车
- **THEN** 切换到 `lineWithMarkers`，按钮和绘图区名称反映新样式，焦点回到按钮

#### Scenario: 受控模式
- **WHEN** `chartStyle` 为 `bars` 时选择 `area`
- **THEN** 回调收到 `area` 一次，属性更新前仍展示 `bars`

#### Scenario: 选择 Renko 样式
- **WHEN** 在样式菜单选择 `renko`
- **THEN** 菜单关闭、图表绘制 Renko 砖块，样式按钮显示 Renko 且后续布局可保存该样式

## ADDED Requirements

### Requirement: ATR-based Renko brick construction
For each valid source bar, Renko SHALL derive a box size from the simple mean True Range of up to the latest 14 valid source bars ending there. A same-direction close move SHALL create one wickless brick per complete box; a reversal SHALL require a move of at least two boxes. Brick OHLC SHALL equal its box endpoints. Source bars SHALL remain unchanged.

#### Scenario: Renko continuation and reversal
- **WHEN** closes cross complete ATR box thresholds in the current direction or cross two boxes in the opposite direction
- **THEN** continuation bricks are added for each box and a reversal begins one box beyond the previous close

#### Scenario: Renko warmup and flat history
- **WHEN** fewer than 14 valid bars are available or the resulting box size is zero/non-finite
- **THEN** available valid ranges determine the size; a bar without a positive box size creates no bricks and raw source bars remain available

### Requirement: Renko source-time and volume alignment
Renko SHALL omit source intervals without bricks and assign each generated brick a uniquely increasing timestamp. Bricks from one source bar SHALL be distributed in order after the preceding source time and through that bar's time; its last brick SHALL retain the exact source time. Volume from omitted bars SHALL carry forward and be divided among the next generated bricks without duplication. Indicators SHALL use raw source OHLCV and align at the source-time brick.

#### Scenario: Multiple bricks from one source bar
- **WHEN** one source close crosses several box thresholds
- **THEN** each brick has a unique increasing time within that source interval and the final brick keeps the source timestamp

#### Scenario: Carry volume through bars without bricks
- **WHEN** source bars do not cross a box threshold before a later bar creates bricks
- **THEN** their accumulated volume is allocated across those bricks exactly once, while indicator inputs remain the original source bars
