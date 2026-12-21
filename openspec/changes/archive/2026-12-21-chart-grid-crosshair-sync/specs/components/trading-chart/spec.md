# Spec Delta

## ADDED Requirements

### Requirement: Optional chart-grid crosshair time synchronization
`TradingChartGrid` SHALL accept `syncCrosshair`, defaulting to `false`. When enabled, hovering a visible panel in normal cursor mode SHALL broadcast the hovered bar's UTC time to the other visible panels. Each receiving chart SHALL snap to its nearest visible bar, show a vertical guide and use its own bar values for the legend. Receiving charts SHALL NOT show a horizontal price line or change their viewport.

#### Scenario: Synchronize visible chart panels
- **WHEN** hover a visible chart's plot with `syncCrosshair` enabled
- **THEN** other visible charts show a vertical guide at the nearest visible bar for the same UTC time and update their local legend values

#### Scenario: Hide when time is not visible
- **WHEN** the synchronized UTC time maps outside a receiving chart's visible time range
- **THEN** that chart hides the synchronized guide without panning or zooming

#### Scenario: Clear synchronization outside the plot
- **WHEN** the source pointer leaves the chart, moves over an axis, or leaves normal cursor mode
- **THEN** synchronized guides and their linked legend values clear from other panels

#### Scenario: Disable synchronization by default or prop
- **WHEN** `syncCrosshair` is omitted or `false`
- **THEN** each panel displays only its own crosshair and does not affect other charts
