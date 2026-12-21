# Spec Delta

## ADDED Requirements

### Requirement: Resizable indicator panes
When separate indicator panes are visible, the chart SHALL provide an accessible horizontal separator between the price pane and the first indicator pane, and between adjacent indicator panes. Dragging a separator SHALL resize its neighboring panes while keeping the price pane at least 120 CSS pixels high and each indicator pane between 48 and 140 CSS pixels. Resizing SHALL NOT change chart data or the horizontal time viewport.

#### Scenario: Resize the price and first indicator pane
- **WHEN** drag the separator between the price pane and the first indicator pane
- **THEN** the price pane and first indicator pane change height in opposite directions while other panes remain unchanged

#### Scenario: Resize adjacent indicator panes
- **WHEN** drag a separator between two indicator panes
- **THEN** only those two panes change height in opposite directions

#### Scenario: Resize with the keyboard
- **WHEN** focus a separator and press ArrowUp or ArrowDown
- **THEN** its neighboring pane heights change by one step, the separator reports its current value, and focus remains on it

#### Scenario: Enforce pane height limits
- **WHEN** drag or keyboard-resize past a pane's supported limits or the minimum price-pane height
- **THEN** the affected pane stops at its limit and the remaining panes stay visible

#### Scenario: Preserve proportions after container resize
- **WHEN** the chart container resizes after indicator panes have been adjusted
- **THEN** the panes retain their relative height proportions subject to the supported min/max bounds

#### Scenario: Save and restore indicator pane proportions
- **WHEN** save and reload a chart layout after resizing indicator panes
- **THEN** the saved relative pane heights are restored; older layouts without pane-height data use the default equal allocation

#### Scenario: Omit separators without indicator panes
- **WHEN** no separate indicator pane is visible
- **THEN** no indicator-pane resize separator is rendered or keyboard-focusable
