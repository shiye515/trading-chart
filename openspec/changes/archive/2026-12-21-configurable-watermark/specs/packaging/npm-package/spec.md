# Spec Delta

## ADDED Requirements

### Requirement: Public watermark option
The package root's ESM and CommonJS declarations SHALL expose optional `TradingChartProps.watermark` as a string.

#### Scenario: Typecheck the watermark prop in both module modes
- **WHEN** a package consumer supplies a string `watermark` to `TradingChart`
- **THEN** the prop typechecks through ESM and CommonJS declarations
