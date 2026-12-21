# Spec Delta

## ADDED Requirements

### Requirement: Export loaded chart data as CSV
The chart SHALL provide `Export chart data` from the plot context menu and Quick Search when primary bars are loaded. It SHALL download the currently loaded primary OHLCV bars at the selected interval and session as chronological CSV rows with the header `time,open,high,low,close,volume`; timestamps SHALL be ISO 8601 UTC. The filename SHALL identify the symbol and interval. Export SHALL use source bars before chart-style transformations.

#### Scenario: Export loaded primary bars
- **WHEN** the user selects Export chart data from either entry point
- **THEN** a CSV downloads with one row per currently loaded primary bar, UTC timestamps and a symbol/interval filename, without changing the chart

#### Scenario: Export during replay
- **WHEN** the user exports while Bar Replay is active
- **THEN** the CSV contains only source bars through the replay cursor and does not contain derived chart-style bars

#### Scenario: No loaded data
- **WHEN** the chart has no loaded primary bars
- **THEN** the context-menu command is disabled and Quick Search does not offer Export chart data

#### Scenario: Browser download failure
- **WHEN** the browser cannot create or download the CSV file
- **THEN** the chart reports an accessible export error and leaves chart state unchanged
