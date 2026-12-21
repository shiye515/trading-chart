# Spec Delta

## ADDED Requirements

### Requirement: Public TradingChart symbol callback type
The package root's ESM and CommonJS type declarations SHALL expose optional `TradingChartProps.onSymbolChange` with a string symbol argument.

#### Scenario: Typecheck a symbol change callback
- **WHEN** a package consumer supplies `onSymbolChange={(symbol) => ...}` to `TradingChart`
- **THEN** the callback parameter is inferred as `string` in both ESM and CommonJS consumer modes
