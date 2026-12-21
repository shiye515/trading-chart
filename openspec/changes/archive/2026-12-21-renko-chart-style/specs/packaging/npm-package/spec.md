# Spec Delta

## ADDED Requirements

### Requirement: Public ChartStyle Renko type
The package root's ESM and CommonJS type declarations SHALL expose `ChartStyle` with the `renko` literal.

#### Scenario: Typecheck Renko in both module modes
- **WHEN** a package consumer assigns `chartStyle: 'renko'` to `TradingChartProps`
- **THEN** the value typechecks through both ESM and CommonJS declarations
