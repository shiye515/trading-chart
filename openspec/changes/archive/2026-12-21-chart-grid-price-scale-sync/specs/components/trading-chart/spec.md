# Spec Delta

## ADDED Requirements

### Requirement: Optional chart-grid manual price-scale synchronization
`TradingChartGrid` SHALL accept `syncPriceScale`, defaulting to `false`. When enabled, dragging a visible panel's price axis in normal cursor mode SHALL share its manual raw-price range with visible sibling panels whose current symbol is identical. Receivers SHALL preserve their own price-axis mode, side, inversion, interval and time viewport. Different symbols SHALL remain independent.

#### Scenario: Synchronize a same-symbol price range
- **WHEN** drag a visible chart's price axis with `syncPriceScale` enabled
- **THEN** visible sibling charts with the same symbol use the resulting manual raw-price range

#### Scenario: Keep different symbols independent
- **WHEN** another visible panel has a different symbol
- **THEN** its price range remains unchanged by the source panel's axis drag

#### Scenario: Preserve receiver axis preferences
- **WHEN** a same-symbol receiver applies a manual price range
- **THEN** its price-axis mode, side, inversion and time viewport remain unchanged

#### Scenario: Ignore incompatible ranges for log mode
- **WHEN** the synchronized range is non-positive and a receiver uses log mode
- **THEN** that receiver keeps its current manual or automatic range

#### Scenario: Keep synchronization opt-in and visible-only
- **WHEN** `syncPriceScale` is omitted or `false`, or a panel is hidden by the grid
- **THEN** no synchronized price range is applied
