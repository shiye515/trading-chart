# Spec Delta

## ADDED Requirements

### Requirement: Public price-alert callback event type
The package root's ESM and CommonJS declarations SHALL export `PriceAlertEvent` and expose optional `TradingChartProps.onPriceAlert` using that event type.

#### Scenario: Typecheck price-alert callback in both module modes
- **WHEN** a package consumer supplies `onPriceAlert` and reads its alert id, symbol, threshold, direction, UTC time and raw bar
- **THEN** the callback and event type typecheck through ESM and CommonJS declarations
