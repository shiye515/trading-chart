# Spec Delta

## ADDED Requirements

### Requirement: Optional chart-grid interval synchronization
`TradingChartGrid` SHALL accept `syncInterval`, defaulting to `false`. When enabled, a visible chart's user-selected interval SHALL be requested for the other visible panels. Each panel SHALL continue using its own datafeed and symbol. Synchronization SHALL NOT change the selected grid layout or split ratios.

#### Scenario: Synchronize visible intervals
- **WHEN** select an interval from a visible panel's interval menu or range tab with `syncInterval` enabled
- **THEN** the other visible panels request the same interval and load their own series at that interval

#### Scenario: Keep controlled panels controlled
- **WHEN** a receiving panel has a controlled `interval` prop
- **THEN** its `onIntervalChange` callback receives the synchronized interval and its displayed interval changes only when the controlling prop updates

#### Scenario: Do not synchronize disabled panels
- **WHEN** a receiving panel's interval controls are disabled for static data
- **THEN** the synchronized interval does not change that panel's interval or data

#### Scenario: Exclude hidden panels and prevent loops
- **WHEN** synchronization reaches a visible panel or a panel becomes hidden
- **THEN** only visible sibling panels are requested; a received interval request SHALL NOT rebroadcast to other panels

#### Scenario: Keep synchronization disabled by default
- **WHEN** `syncInterval` is omitted or `false`
- **THEN** changing one panel's interval does not change another panel's interval
