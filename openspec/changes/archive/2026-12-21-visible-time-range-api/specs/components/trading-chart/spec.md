# Spec Delta

## ADDED Requirements

### Requirement: Apply an external visible time range
`TradingChart` SHALL accept optional `visibleTimeRange` as a UTC millisecond range. When the range maps to loaded bars, the chart SHALL apply it after data and plot geometry are ready. Prop changes SHALL NOT trigger `onVisibleTimeRangeChange`. Unmappable ranges SHALL leave the current or default view unchanged without fetching history.

#### Scenario: Apply an external range
- **WHEN** the parent supplies or changes `visibleTimeRange` and loaded bars cover it
- **THEN** the chart displays that UTC time window without reporting the prop update as a user change

#### Scenario: Requested range is not covered
- **WHEN** the current loaded bars cannot map the requested `visibleTimeRange`
- **THEN** the chart keeps its current or default view and makes no history request

### Requirement: Report visible time range requests
`TradingChart` SHALL accept optional `onVisibleTimeRangeChange`. Without `visibleTimeRange`, it SHALL update locally and report viewport changes. With a controlled range prop, user and grid-sync requests SHALL report the requested UTC range and the displayed window SHALL remain at the prop until it changes.

#### Scenario: Request a controlled pan or zoom
- **WHEN** the user pans or zooms while `visibleTimeRange` is supplied
- **THEN** `onVisibleTimeRangeChange` receives the requested UTC range and the display waits for the parent prop update

#### Scenario: Observe an uncontrolled viewport
- **WHEN** the parent supplies only `onVisibleTimeRangeChange` and the user pans or zooms
- **THEN** the chart updates locally and reports the new visible UTC range

#### Scenario: Receive a synchronized grid range
- **WHEN** a controlled chart receives a time range through `syncTimeScale`
- **THEN** it reports the requested range and keeps displaying its prop until the parent updates it
