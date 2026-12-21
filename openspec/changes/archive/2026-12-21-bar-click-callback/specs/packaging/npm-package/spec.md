# Spec Delta

## ADDED Requirements

### Requirement: Public bar click event type
The package root's ESM and CommonJS declarations SHALL export `BarClickEvent` and expose optional `TradingChartProps.onBarClick` using that type.

#### Scenario: Typecheck bar click callback in both module modes
- **WHEN** a package consumer supplies `onBarClick` and reads its time, bar and nullable price
- **THEN** the callback and event type typecheck through ESM and CommonJS declarations
