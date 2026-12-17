# packaging/npm-package Specification (delta)

## ADDED Requirements

### Requirement: Public mark type declarations

The package root SHALL export the `MarkRequest`, `ChartMark`, and `TimescaleMark` types from both ESM and CommonJS declaration entry points. These type additions SHALL not change runtime exports or require a package manifest change.

#### Scenario: ESM and CommonJS mark types
- **WHEN** a TypeScript consumer imports mark types through either package resolution mode
- **THEN** `MarkRequest`, `ChartMark`, and `TimescaleMark` resolve from the package root
