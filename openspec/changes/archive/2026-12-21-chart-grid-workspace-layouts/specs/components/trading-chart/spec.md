# Spec Delta

## ADDED Requirements

### Requirement: Manage named chart-grid workspaces
`TradingChartGrid` SHALL offer accessible Save grid layout and Chart grid layouts controls. Its optional `gridLayoutStorage` adapter SHALL default to browser `localStorage`; `null` SHALL disable persistence. Users SHALL be able to save, list, load and delete named workspaces. Storage failures SHALL be announced without changing the current grid or chart state.

#### Scenario: Save a workspace
- **WHEN** save a valid name while every child panel exposes chart state
- **THEN** one named workspace is stored and appears in the layouts manager

#### Scenario: Disable workspace persistence
- **WHEN** `gridLayoutStorage` is `null` or unavailable
- **THEN** persistence actions are disabled with an accessible explanation

### Requirement: Persist complete grid and child chart configuration
A saved workspace SHALL contain the selected grid preset, column and row split ratios, and each child chart's saved-layout configuration in panel order. Each child configuration SHALL include its existing chart layout state, including symbol, interval, style, theme, indicators and drawings.

#### Scenario: Restore panel configurations
- **WHEN** load a saved workspace with a matching set of chart panels
- **THEN** the preset and split ratios return and each panel restores its corresponding saved chart configuration

### Requirement: Validate workspace restoration before applying
A workspace SHALL be validated against the current panel count and child chart readiness before changes are applied. If panel counts differ, content is invalid, or any chart cannot prepare its saved configuration, the restore SHALL fail without partially changing the grid or any chart.

#### Scenario: Reject a workspace with a different panel count
- **WHEN** load a saved workspace whose panel count differs from the current grid
- **THEN** an accessible error is shown and all current layouts and chart states remain unchanged

#### Scenario: Reject a chart configuration that cannot load
- **WHEN** any child chart cannot resolve or validate its saved configuration
- **THEN** no child chart or grid setting is changed and the failure is announced
