# Spec Delta

## ADDED Requirements

### Requirement: Public price precision option
The package root's ESM and CommonJS declarations SHALL expose optional `TradingChartProps.pricePrecision` as a number.

#### Scenario: Typecheck configured price precision in both module modes
- **WHEN** a package consumer supplies an integer `pricePrecision` to `TradingChart`
- **THEN** the prop typechecks through ESM and CommonJS declarations
