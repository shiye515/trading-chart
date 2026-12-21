# Spec Delta

## ADDED Requirements

### Requirement: Create a local price alert at a chart price
The chart context menu SHALL provide `Add price alert` when primary chart data is loaded. Selecting it SHALL use the raw price at the pointer and allow the user to choose crossing-up, crossing-down or either-direction behavior. The alert SHALL begin monitoring only after creation and SHALL not trigger from earlier loaded bars.

#### Scenario: Create an alert from the plot
- **WHEN** the user opens the chart context menu at a valid plot price and selects Add price alert
- **THEN** an alert is created at that raw price with the selected crossing direction

#### Scenario: No primary data
- **WHEN** no primary bars are loaded
- **THEN** Add price alert is unavailable

#### Scenario: Replay is active
- **WHEN** Bar Replay is active or waiting for a start bar
- **THEN** Add price alert is unavailable

### Requirement: Trigger local alerts on subsequent close crossings
An active alert SHALL trigger once when a subsequent primary bar close crosses its threshold in the configured direction. Crossing-up SHALL require the previous close to be below the threshold and the new close at or above it; crossing-down SHALL require the previous close above the threshold and the new close at or below it. Either-direction SHALL accept either crossing. A triggered alert SHALL remain visible with triggered status and SHALL not trigger again.

#### Scenario: Trigger upward and downward crossings
- **WHEN** a subsequent close crosses an alert threshold in its configured direction
- **THEN** the alert changes to triggered once and the chart announces the symbol, threshold and direction in an accessible live status

#### Scenario: Do not trigger without a crossing
- **WHEN** consecutive closes remain on the same side of the threshold, or equal it without entering from the required side
- **THEN** the alert remains active and no trigger message is announced

#### Scenario: Do not replay historical crossings
- **WHEN** an alert is created while loaded historical bars already lie beyond its threshold
- **THEN** it remains active until a subsequent close crosses from the required side

#### Scenario: Do not evaluate replay cursor movement
- **WHEN** Bar Replay changes its visible cursor bars
- **THEN** alerts do not trigger from replayed historical closes; on exit, active alerts resume from the current full-data latest close

### Requirement: Display and manage chart-local alerts
Active alerts SHALL draw a horizontal threshold line in the price plot and appear in an accessible alert manager with their price, direction and active/triggered status. Users SHALL be able to remove alerts. Alerts SHALL remain in memory only for the current chart instance and SHALL clear when its symbol or data source changes; they SHALL not be saved in chart layouts.

#### Scenario: View and remove an alert
- **WHEN** one or more alerts exist
- **THEN** the alert manager lists each alert's threshold, direction and status and permits removal

#### Scenario: Clear alerts on source change
- **WHEN** the chart changes symbol or data source
- **THEN** alerts from the prior instrument/source are removed

## MODIFIED Requirements

### Requirement: Chart body context menu
右键点击价格或指标绘图区（不含价格轴和时间轴）SHALL 抑制浏览器原生菜单，并在指针附近打开可访问的 `menu`。菜单 SHALL 提供 Reset chart view、Export chart data、Add price alert、Manage price alerts、Add text note、Object tree、Settings、Hide all drawings 和 Remove all drawings；Add price alert 在没有主图数据、指针不在主价格窗格或 Bar Replay 活跃时不可用。Manage price alerts 在没有提醒时不可用。

#### Scenario: Open at pointer in the plot
- **WHEN** 在主价格或指标绘图区右键
- **THEN** 浏览器菜单被抑制，图表上下文菜单在指针附近视口范围内打开并聚焦首个可用项

#### Scenario: Reset chart view
- **WHEN** 在上下文菜单选择 Reset chart view
- **THEN** 水平视野回到默认范围并清除范围预设和十字光标，数据、周期、样式、指标、绘图与价格轴设置保持不变

#### Scenario: Start text note
- **WHEN** 选择 Add text note
- **THEN** 菜单关闭并进入 Text 绘图模式，后续在价格绘图区点击打开文字编辑器

#### Scenario: Open chart dialogs
- **WHEN** 选择 Object tree 或 Settings
- **THEN** 上下文菜单关闭并打开对应对话框

#### Scenario: Toggle and remove drawings
- **WHEN** 选择 Hide all drawings，或在有绘图时选择 Remove all drawings
- **THEN** 可见性复选项反映当前状态并切换显示；移除命令清空全部绘图对象及选择

#### Scenario: Empty drawings
- **WHEN** 当前没有绘图对象
- **THEN** Hide all drawings 和 Remove all drawings 不可用，且不会改变绘图状态

#### Scenario: Axis context menus and keyboard dismissal
- **WHEN** 在价格轴右键，或在绘图区菜单打开时按 Escape、方向键、Enter 或 Tab
- **THEN** 价格轴仍使用其专属菜单；图表菜单遵循统一键盘导航、关闭和焦点返回行为

#### Scenario: Create a price alert from the context menu
- **WHEN** 在有主图数据且不处于 Bar Replay 时，从主价格窗格位置选择 Add price alert
- **THEN** 上下文菜单关闭，并打开使用指针 raw price 的价格提醒表单

#### Scenario: Manage existing price alerts
- **WHEN** 存在价格提醒并选择 Manage price alerts
- **THEN** 上下文菜单关闭并打开提醒列表，可查看状态并移除提醒
