# Spec Delta

## ADDED Requirements

### Requirement: Multi-chart grid layout
The exported `TradingChartGrid` SHALL arrange one or more chart children in single, two-column, two-row or four-panel presets. An accessible layout selector SHALL indicate the active preset; presets SHALL be disabled when fewer children than required are supplied. Visible panels SHALL fill the available grid area.

#### Scenario: Select an available preset
- **WHEN** select a preset whose chart-count requirement is met
- **THEN** the requested number of panels appears in the specified arrangement and the active preset is announced

#### Scenario: Disable unavailable presets
- **WHEN** fewer chart children are supplied than a preset requires
- **THEN** that preset control is disabled and cannot be selected

#### Scenario: Resize the grid container
- **WHEN** the parent grid container changes size
- **THEN** visible chart panels resize to their cells and redraw without distortion

### Requirement: Controlled chart-grid selection
`TradingChartGrid` SHALL accept a controlled `layout` or an uncontrolled `defaultLayout` (defaulting to single). Selecting a supported preset SHALL call `onLayoutChange`; in controlled mode the visible layout SHALL follow the `layout` prop.

#### Scenario: Select an uncontrolled preset
- **WHEN** select a supported preset without a controlled `layout`
- **THEN** the selected preset remains active until changed again

#### Scenario: Request a controlled preset
- **WHEN** select a supported preset while a controlled `layout` is supplied
- **THEN** `onLayoutChange` reports the request and the visible layout changes after the prop update

### Requirement: Independent chart-panel state
Each chart child SHALL retain its own `TradingChart` state. Switching presets SHALL hide excess children without unmounting them, preserving their viewport, drawings and indicators for when they are shown again. Child chart state SHALL remain independent from other panels.

#### Scenario: Restore a hidden panel
- **WHEN** switch from a preset that displays a child to one that hides it, then switch back
- **THEN** the child's prior chart state is restored without changes to other panels
