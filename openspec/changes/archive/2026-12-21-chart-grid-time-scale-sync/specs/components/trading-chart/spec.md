# Spec Delta

## ADDED Requirements

### Requirement: Optional chart-grid time-scale synchronization
`TradingChartGrid` SHALL accept `syncTimeScale`, defaulting to `false`. When enabled, horizontal panning or wheel zooming in a visible panel's normal cursor plot SHALL broadcast its visible UTC time range to other visible panels. Each receiver SHALL map that range through its own bars and viewport without changing its price scale. The grid layout and splits SHALL remain unchanged.

#### Scenario: Synchronize a pan or wheel zoom
- **WHEN** pan or wheel-zoom the time scale of a visible panel with `syncTimeScale` enabled
- **THEN** other visible panels show the corresponding UTC time range while keeping their own price scales and chart data

#### Scenario: Keep a receiver unchanged when history is insufficient
- **WHEN** a receiving chart cannot map the requested start time because its loaded data does not cover that range
- **THEN** it keeps its current viewport and does not pan or zoom to another range

#### Scenario: Do not rebroadcast a received time range
- **WHEN** a panel applies a time range received from another panel
- **THEN** it does not broadcast that change back to the grid

#### Scenario: Do not synchronize hidden panels or disabled mode
- **WHEN** a panel is hidden by the current layout or `syncTimeScale` is omitted or `false`
- **THEN** no synchronized time range is applied to that panel
