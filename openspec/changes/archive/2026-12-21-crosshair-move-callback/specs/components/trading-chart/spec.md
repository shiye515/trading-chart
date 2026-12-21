# Spec Delta

## ADDED Requirements

### Requirement: Report local crosshair data
`TradingChart` SHALL accept optional `onCrosshairMove`. When the local crosshair maps to a loaded primary bar, it SHALL report a `CrosshairMoveEvent` whose UTC millisecond `time` matches the raw primary `Bar`. `price` SHALL be the original price under the pointer in the main price pane and `null` outside that pane. Replay events SHALL not expose bars beyond the replay cursor. When the local crosshair clears, the callback SHALL receive `null`.

#### Scenario: Hover a primary bar
- **WHEN** the local crosshair moves over a loaded primary bar in the main price pane
- **THEN** `onCrosshairMove` receives that raw bar, its UTC time and the pointer's original price

#### Scenario: Hover another pane
- **WHEN** the local crosshair moves over an indicator pane
- **THEN** `onCrosshairMove` reports the mapped primary bar and time with `price: null`

#### Scenario: Clear the local crosshair
- **WHEN** the pointer leaves the chart or the local crosshair is cleared
- **THEN** `onCrosshairMove` receives `null`

#### Scenario: Respect Bar Replay cursor
- **WHEN** the local crosshair moves during Bar Replay
- **THEN** the reported bar is no later than the replay cursor

### Requirement: Report synchronized crosshair data
When `syncCrosshair` displays a vertical guide in a receiving chart, its optional `onCrosshairMove` SHALL report the nearest loaded primary bar for that guide's UTC time with `price: null`. When the synchronized guide clears or is outside the receiver's visible range, the callback SHALL receive `null`.

#### Scenario: Receive synchronized crosshair time
- **WHEN** another visible panel moves its crosshair to a time represented in this chart's visible data
- **THEN** this chart reports the nearest loaded primary bar and UTC time with `price: null`

#### Scenario: Clear a synchronized crosshair
- **WHEN** the source crosshair leaves or its time is outside the receiver's visible range
- **THEN** the receiver reports `null`
