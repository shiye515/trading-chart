# Spec Delta

## ADDED Requirements

### Requirement: Optional chart-grid symbol synchronization
`TradingChartGrid` SHALL accept `syncSymbol`, defaulting to `false`. When enabled, selecting a search result in a visible datafeed-backed panel SHALL request that symbol in other visible datafeed-backed panels. Each receiver SHALL resolve the symbol through its own datafeed and retain its own interval, style, indicators and price-scale preferences. Panels without a datafeed or with static `data` SHALL remain unchanged.

#### Scenario: Synchronize a selected symbol
- **WHEN** select a symbol search result in a visible datafeed-backed chart with `syncSymbol` enabled
- **THEN** other visible datafeed-backed panels request the same symbol using their own feeds

#### Scenario: Preserve panel-specific chart settings
- **WHEN** a receiver changes symbol due to synchronization
- **THEN** its interval, style, indicators and price-scale preferences remain unchanged

#### Scenario: Keep static-data and built-in panels unchanged
- **WHEN** a sibling has static `data` or no datafeed
- **THEN** symbol synchronization does not change its symbol or displayed data

#### Scenario: Exclude hidden panels and prevent rebroadcast
- **WHEN** a panel is hidden by the current grid or applies a received symbol
- **THEN** hidden panels are not updated and a receiving panel does not rebroadcast the symbol

#### Scenario: Keep synchronization disabled by default
- **WHEN** `syncSymbol` is omitted or `false`
- **THEN** selecting a symbol in one panel does not change another panel
