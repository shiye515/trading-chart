# Spec Delta

## ADDED Requirements

### Requirement: Curve placement and geometry
Line drawing tools and Quick Search SHALL provide Curve. Three UTC/raw-price anchors SHALL define the start, end and quadratic control point. Curve SHALL render as a smooth open path without fill. After each anchor, preview SHALL follow the pointer; the third point SHALL commit the curve without changing the chart view.

#### Scenario: Create a Curve
- **WHEN** select Curve and place a start, end and control point
- **THEN** a smooth open curve connects the start and end, bending toward the control point

#### Scenario: Preview and cancel a Curve
- **WHEN** place fewer than three anchors, move the pointer, then press Escape
- **THEN** the preview follows the pointer and Escape creates no Curve object or history step

### Requirement: Curve editing and lifecycle
A committed Curve SHALL allow editing its start, end and control point independently and moving the whole curve. The path SHALL recalculate from the three anchors and follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit the Curve control point
- **WHEN** drag the control-point handle or either endpoint
- **THEN** the curve updates from the changed anchor while the other anchors remain fixed

#### Scenario: Persist and clear a Curve
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** all three anchors persist through history/layout and the Curve is cleared with chart-local drawings on source changes
