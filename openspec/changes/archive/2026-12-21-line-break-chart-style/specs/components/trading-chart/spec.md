# Spec Delta

## MODIFIED Requirements

### Requirement: 样式菜单和受控选择
顶栏样式按钮 SHALL 显示当前图标与可访问名称，使用统一键盘菜单和单选语义，依次提供 `bars`、`candles`、`hollowCandles`、`hlcBars`、`line`、`lineWithMarkers`、`stepLine`、`area`、`hlcArea`、`baseline`、`columns`、`highLow`、`heikinAshi`、`lineBreak`。导出对应联合类型 `ChartStyle`。`chartStyle` 优先于仅初始化使用的 `defaultChartStyle`。选择后关闭菜单并调用可选的 `onChartStyleChange`，受控时等待属性更新。

#### Scenario: 默认和外部数据
- **WHEN** 使用外部数据打开样式菜单且未指定样式
- **THEN** 14 项中只有普通蜡烛选中，焦点位于该项

#### Scenario: 键盘切换
- **WHEN** 初始样式为 `line`，打开菜单后按向下键和回车
- **THEN** 切换到 `lineWithMarkers`，按钮和绘图区名称反映新样式，焦点回到按钮

#### Scenario: 受控模式
- **WHEN** `chartStyle` 为 `bars` 时选择 `area`
- **THEN** 回调收到 `area` 一次，属性更新前仍展示 `bars`

### Requirement: Line Break chart style
Line Break SHALL 使用固定三线反转规则，根据源 bar 的收盘价生成无影线的线形蜡烛。上涨趋势在收盘价高于最近生成线时延续；收盘价严格低于最近三根生成线收盘价的最低值时反转。下跌趋势对称处理。未生成新线的源时间槽 SHALL 保持在时间轴位置但不绘制价格 bar，其成交量累计至下一根生成线。指标仍按原始源 OHLCV 计算。

#### Scenario: Line Break continuation and reversal
- **WHEN** 收盘价延续当前方向，或反向突破最近三根生成线的极值
- **THEN** 生成一根以最近生成线收盘价为开盘、当前收盘价为收盘且高低限于实体的线；小于或等于反转阈值的未突破反向值不生成线

#### Scenario: Line Break skipped source bars
- **WHEN** 一个源 bar 未触发延续或反转线
- **THEN** 该时间位置不绘制价格 bar，保留源时间槽，并将该 bar 成交量累计到下一根生成线

#### Scenario: Line Break series alignment
- **WHEN** 切换 Line Break 样式、平移或缩放图表
- **THEN** 时间轴、光标、绘图锚点和指标均保留源 bar 时间对齐，未生成线的位置显示为空槽
