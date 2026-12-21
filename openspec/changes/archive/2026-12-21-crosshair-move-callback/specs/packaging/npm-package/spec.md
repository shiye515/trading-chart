# Spec Delta

## ADDED Requirements

### Requirement: Public crosshair move event type
The package root's ESM and CommonJS declarations SHALL export `CrosshairMoveEvent` and expose optional `TradingChartProps.onCrosshairMove` with a nullable event argument.

#### Scenario: Typecheck crosshair callback in both module modes
- **WHEN** a package consumer supplies `onCrosshairMove` and reads its time, bar and nullable price
- **THEN** the callback and event type typecheck through ESM and CommonJS declarations
