# Spec Delta

## MODIFIED Requirements

### Requirement: 平移与缩放
组件 SHALL 支持在主窗格内水平拖拽平移可见范围，滚轮以指针位置为中心缩放可见 K 线数量，双击恢复由 `defaultVisibleBars` 决定的默认时间视野；Zoom in 工具 SHALL 通过拖拽选区放大主窗格的时间和价格范围。用户平移或缩放时间窗口后，底栏当前高亮的范围标签 SHALL 取消高亮。价格轴上的操作 SHALL 保留时间窗口、周期和范围高亮。光标选择模式中的空白处拖拽 SHALL 平移图表；活动绘图工具的点击与拖动 SHALL 优先执行相应工具，不得误触发平移。

#### Scenario: 拖拽平移
- **WHEN** 在选择模式按住并向左拖动主窗格空白处
- **THEN** 可见范围向更晚的 K 线移动

#### Scenario: 滚轮缩放
- **WHEN** 在主窗格上滚动滚轮
- **THEN** 可见 K 线数量减少或增多，缩放以指针位置为锚点

#### Scenario: 双击复位
- **WHEN** 先平移或缩放，再双击主窗格空白处
- **THEN** 视野复位为最新端按 `defaultVisibleBars` 显示的默认时间视野

#### Scenario: 交互取消范围高亮
- **WHEN** 选中范围标签后拖拽或滚轮缩放主窗格空白处
- **THEN** 该范围标签不再高亮

#### Scenario: 绘图拖动不平移图表
- **WHEN** 在绘图工具模式中拖动创建矩形
- **THEN** 添加矩形且横向时间视野不变

#### Scenario: 放大选中区域
- **WHEN** 激活 Zoom in 并在价格绘图区拖动宽、高均至少为 8 CSS 像素的矩形后释放
- **THEN** 可见时间范围与价格范围适配所选区域，当前价格轴模式、轴侧和倒置状态保持不变，范围标签取消高亮，且不创建绘图或历史项

## REMOVED Requirements

### Requirement: 默认视野与范围标签
**Reason:** The default bar count is now configurable, and its contract is separated from the existing range-tab schedule.

**Migration:** Existing consumers retain the 650-bar default. Range tabs keep their current periods, durations and highlight behavior.

## ADDED Requirements

### Requirement: Default visible bar count option
`TradingChart` SHALL accept optional `defaultVisibleBars` as an integer from 1 through 6,000, defaulting to 650. Invalid values SHALL fall back to 650.

#### Scenario: 默认视野
- **WHEN** `defaultVisibleBars` is omitted and 1,000 bars are supplied
- **THEN** the initial and reset view shows the latest 650 bars

#### Scenario: Fewer bars and invalid values
- **WHEN** fewer bars than requested are available, or `defaultVisibleBars` is fractional, non-positive or greater than 6,000
- **THEN** fewer bars show all available data, while an invalid value uses the default of 650

### Requirement: Default visible viewport behavior
Initial display, data replacement and default resets SHALL show up to `defaultVisibleBars` latest bars, subject to minimum bar width. A supplied `visibleTimeRange` SHALL control the viewport. On interval changes, a covered prior UTC range SHALL be preserved; otherwise the new series SHALL use its configured default view.

#### Scenario: Configure the default view
- **WHEN** `defaultVisibleBars` is 900 and at least 900 bars are available
- **THEN** the default view shows 900 bars

#### Scenario: Explicit visible range
- **WHEN** both `defaultVisibleBars` and a valid `visibleTimeRange` are supplied
- **THEN** the explicit time range controls the viewport

#### Scenario: 周期切换保持时间范围
- **WHEN** 在 `1h` 周期下平移到某一时间段后切换到 `15m`
- **THEN** 可见时间段的起止与切换前一致（容差为一个 `15m` 周期）

#### Scenario: 新序列覆盖不足
- **WHEN** 在 `1D` 周期下平移到一年前的数据后切换到 `1h`
- **THEN** 图表显示 `1h` 序列按 `defaultVisibleBars` 配置的默认视野

### Requirement: Datafeed default history target
The primary Datafeed SHALL load enough history to populate `defaultVisibleBars`, unless its provider reaches the start of available history.

#### Scenario: Load configured Datafeed history
- **WHEN** `defaultVisibleBars` is 900 and the Datafeed has at least 900 bars available
- **THEN** enough history is loaded to fill the default view

### Requirement: 范围标签周期与时长映射
底栏 SHALL 提供 `5y`、`1y`、`6m`、`3m`、`1m`、`5d`、`1d` 范围标签，各标签对应以下周期和可见时长。图表自管数据时，选择标签 SHALL 设置对应周期与截至最后一根 K 线的可见时长并高亮；受控周期时只请求周期，不改变高亮。

| 标签 | 周期   | 时长   |
| ---- | ------ | ------ |
| 5y   | 1 周   | 5 年   |
| 1y   | 1 周   | 1 年   |
| 6m   | 2 小时 | 6 个月 |
| 3m   | 1 小时 | 3 个月 |
| 1m   | 30 分钟 | 1 个月 |
| 5d   | 5 分钟 | 5 天   |
| 1d   | 1 分钟 | 1 天   |

#### Scenario: 选择范围标签
- **WHEN** 用户选择 `1d` 范围标签
- **THEN** 图表切换至 `1m` 周期并显示最后一根 K 线前一日的可见范围

#### Scenario: 范围标签取消高亮
- **WHEN** 选中 `1d` 标签后通过周期菜单切换周期
- **THEN** `1d` 标签不再高亮
