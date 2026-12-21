# Spec Delta

## ADDED Requirements

### Requirement: Public visible time range types
The package root's ESM and CommonJS declarations SHALL export `TimeRange` and expose `TradingChartProps.visibleTimeRange` and `onVisibleTimeRangeChange` using that type.

#### Scenario: Typecheck visible range props in both module modes
- **WHEN** a package consumer supplies a UTC `TimeRange` and a range-change callback to `TradingChart`
- **THEN** both props typecheck through ESM and CommonJS declarations
