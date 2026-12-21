# Spec Delta

## ADDED Requirements

### Requirement: Report primary bar clicks
`TradingChart` SHALL accept optional `onBarClick`. A completed non-drag primary click or tap in Cursor mode that maps to a loaded primary bar SHALL report a `BarClickEvent` containing UTC millisecond `time`, the raw primary `bar`, and the original main-pane `price`; `price` SHALL be `null` in indicator panes. The event time SHALL match `bar.time`, and Bar Replay SHALL limit reports to bars through its cursor. The callback SHALL not change chart state.

#### Scenario: Click a primary bar
- **WHEN** the user clicks or taps a loaded bar in the main price pane in Cursor mode
- **THEN** `onBarClick` receives that raw bar, its UTC time and the pointer's original price

#### Scenario: Click an indicator pane
- **WHEN** the user clicks or taps within a loaded bar's time position in an indicator pane in Cursor mode
- **THEN** `onBarClick` reports the mapped primary bar and time with `price: null`

#### Scenario: Click during Bar Replay
- **WHEN** the user clicks a loaded bar while Bar Replay is active
- **THEN** `onBarClick` reports no bar later than the replay cursor

### Requirement: Ignore non-click chart gestures
`onBarClick` SHALL NOT fire for pointer drags, clicks on price/time axes, drawing-tool interactions or the click used to choose a Bar Replay start.

#### Scenario: Ignore a drag or axis click
- **WHEN** the user drags to pan the chart or clicks a price/time axis
- **THEN** `onBarClick` is not invoked

#### Scenario: Ignore drawing and Replay selection
- **WHEN** the user clicks with a drawing tool active, selects an existing drawing, or chooses a Bar Replay start bar
- **THEN** `onBarClick` is not invoked
