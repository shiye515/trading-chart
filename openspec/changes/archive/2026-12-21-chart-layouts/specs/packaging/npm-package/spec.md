# packaging/npm-package Specification (delta)

## ADDED Requirements

### Requirement: Public layout storage declarations

The package root SHALL export `ChartLayoutSummary`, `ChartLayoutRecord`, `LayoutStorage`, and the `TradingChartProps.layoutStorage` property through both ESM and CommonJS declaration entry points. These additions SHALL not create runtime exports, change the package manifest, or add a runtime dependency.

#### Scenario: ESM and CommonJS layout types
- **WHEN** a TypeScript consumer resolves the package root through either module mode
- **THEN** it can implement `LayoutStorage` and use `ChartLayoutSummary` and `ChartLayoutRecord` without errors
