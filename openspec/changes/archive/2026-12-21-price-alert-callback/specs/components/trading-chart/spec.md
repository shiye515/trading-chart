# Spec Delta

## ADDED Requirements

### Requirement: Report local price-alert trigger events
`TradingChart` SHALL accept optional `onPriceAlert`. When a local alert first transitions from active to triggered on a subsequent primary close crossing, the callback SHALL receive a `PriceAlertEvent` containing the alert id, current symbol, raw threshold price, crossing direction, triggering bar UTC time and raw primary bar. Each alert SHALL invoke the callback at most once. Historical bars, alert creation and Bar Replay cursor movement SHALL not invoke it.

#### Scenario: Report one local alert crossing
- **WHEN** a subsequent non-Replay primary close crosses an active alert threshold
- **THEN** `onPriceAlert` receives that alert's id, symbol, raw threshold, direction and raw triggering bar once

#### Scenario: Report multiple alerts from one close update
- **WHEN** one primary close crosses more than one active alert
- **THEN** `onPriceAlert` is called once for each newly triggered alert

#### Scenario: Ignore non-triggering events
- **WHEN** alerts are created, history loads, the close does not cross, or Bar Replay moves its cursor
- **THEN** `onPriceAlert` is not invoked
