# Spec Delta

## ADDED Requirements

### Requirement: Resizable chart-grid panels
The two-column, two-row and four-panel grid presets SHALL provide separators for resizing panel splits. Pointer dragging SHALL adjust a split between 20% and 80%; ArrowLeft/ArrowRight SHALL resize column splits and ArrowUp/ArrowDown SHALL resize row splits. Four-panel layouts SHALL allow column and row splits to change independently. Single-chart layouts SHALL not expose separators.

#### Scenario: Resize two columns with a pointer
- **WHEN** drag the vertical separator in a two-column layout
- **THEN** the left and right panel sizes update continuously and remain within the 20–80% bounds

#### Scenario: Resize two rows with the keyboard
- **WHEN** focus a horizontal separator in a two-row layout and press ArrowUp or ArrowDown
- **THEN** the top and bottom split changes in the requested direction and the separator exposes its current value

#### Scenario: Resize a four-panel layout
- **WHEN** drag or keyboard-adjust a vertical or horizontal separator in a four-panel layout
- **THEN** only the matching column or row ratio changes, with both panels in that band sharing the adjusted split

#### Scenario: No separators in a single-chart layout
- **WHEN** the grid uses the single-chart preset
- **THEN** no resize separators are rendered or keyboard focusable
