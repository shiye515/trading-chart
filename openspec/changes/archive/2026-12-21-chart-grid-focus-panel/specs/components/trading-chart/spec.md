# Spec Delta

## ADDED Requirements

### Requirement: Focus and restore chart-grid panels
In a multi-panel layout, each visible chart panel SHALL provide an accessible focus control. Focusing a panel SHALL expand it across the grid pane area while preserving the selected preset and split ratios for restoration. A restore control SHALL return to the prior layout. All chart children SHALL remain mounted throughout.

#### Scenario: Focus a chart panel
- **WHEN** activate a visible panel's focus control in a multi-panel layout
- **THEN** that chart fills the grid pane area, the control announces restore, and other charts remain mounted but hidden

#### Scenario: Restore the previous grid layout
- **WHEN** activate restore while a panel is focused
- **THEN** the previous preset, split ratios and visible panel arrangement return

#### Scenario: Change the selected preset while focused
- **WHEN** select another available grid preset while a panel is focused
- **THEN** focus mode ends and the newly selected preset is displayed

#### Scenario: Keep single-chart layout unchanged
- **WHEN** the grid contains one chart or uses the single-chart preset
- **THEN** no panel focus control is displayed
