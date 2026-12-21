# Spec Delta

## ADDED Requirements

### Requirement: Expose a go-to-latest action
When the latest loaded primary bar is outside the visible range and Bar Replay is inactive, the bottom toolbar SHALL expose an accessible `Go to latest bar` action. It SHALL be hidden or disabled when no primary bars are loaded or the latest bar is already visible.

#### Scenario: Browse away from the latest bar
- **WHEN** the user pans until the newest loaded bar is outside the visible range
- **THEN** the bottom toolbar exposes `Go to latest bar`

#### Scenario: Latest bar is visible or replay is active
- **WHEN** the newest loaded bar is visible, no primary bars are loaded, or Bar Replay is active
- **THEN** `Go to latest bar` is unavailable

### Requirement: Return to the latest loaded bar without resetting zoom
Activating `Go to latest bar` SHALL move the newest loaded primary bar to the right edge using the existing right margin. It SHALL preserve current bar spacing and price-scale settings, clear the active range highlight and crosshair, and SHALL NOT fetch history.

#### Scenario: Preserve zoom and price scale
- **WHEN** the user activates `Go to latest bar` after browsing history
- **THEN** the newest loaded bar is visible at the right edge while horizontal bar spacing and price-scale settings remain unchanged

#### Scenario: Use loaded data only
- **WHEN** the user activates `Go to latest bar` with a datafeed
- **THEN** the chart uses the newest loaded bar without requesting future history

### Requirement: Synchronize and control go-to-latest requests
When `syncTimeScale` is enabled, activating `Go to latest bar` SHALL broadcast the resulting visible UTC range to visible sibling panels. With a controlled `visibleTimeRange`, the chart SHALL report the requested range through `onVisibleTimeRangeChange` and keep displaying its prop until the parent updates it.

#### Scenario: Synchronize latest-bar navigation
- **WHEN** a visible chart activates `Go to latest bar` with `syncTimeScale` enabled
- **THEN** visible sibling panels request the resulting UTC range while retaining their own price scales

#### Scenario: Respect controlled visible range
- **WHEN** a controlled chart activates `Go to latest bar`
- **THEN** it reports the latest-range request and continues displaying the current prop until it changes
