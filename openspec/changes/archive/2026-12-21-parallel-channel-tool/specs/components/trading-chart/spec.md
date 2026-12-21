# Spec Delta

## ADDED Requirements

### Requirement: Parallel Channel drawing
Geometric shapes SHALL provide a Parallel Channel tool. The first two UTC/raw-price anchors SHALL define the baseline, and a third anchor SHALL define the perpendicular offset. The drawing SHALL render two parallel boundaries, a translucent band and a center line. All three anchors SHALL remain editable and the channel SHALL preserve them through viewport and price-scale changes.

#### Scenario: Create a Parallel Channel
- **WHEN** select Parallel Channel and place two baseline points followed by an offset point
- **THEN** preview updates for each point and the completed drawing shows parallel boundaries around the baseline without changing the chart view

#### Scenario: Adjust channel width
- **WHEN** select a Parallel Channel and drag its third anchor
- **THEN** both boundaries move symmetrically around the unchanged baseline according to the new perpendicular offset

#### Scenario: Move or edit channel geometry
- **WHEN** drag the channel body or either baseline anchor
- **THEN** the body move translates all three anchors and a baseline endpoint edit updates the line direction while preserving the offset point's relative anchor

#### Scenario: Cancel incomplete channel
- **WHEN** press Escape before placing the third anchor
- **THEN** no channel is committed and no drawing history step is added

#### Scenario: Parallel Channel lifecycle
- **WHEN** lock/hide/delete, undo/redo, save/load a layout or change symbol/data source
- **THEN** the channel follows existing drawing-object state, history, layout and cleanup behavior
