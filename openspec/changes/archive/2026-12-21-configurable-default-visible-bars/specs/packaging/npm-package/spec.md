# Spec Delta

## ADDED Requirements

### Requirement: Public default visible bars option
The package root's ESM and CommonJS declarations SHALL expose optional `TradingChartProps.defaultVisibleBars` as a number. Supported integer values are 1 through 6,000; the default is 650.

#### Scenario: Typecheck defaultVisibleBars in both module modes
- **WHEN** a package consumer supplies `defaultVisibleBars` to `TradingChart`
- **THEN** the prop typechecks through ESM and CommonJS declarations
