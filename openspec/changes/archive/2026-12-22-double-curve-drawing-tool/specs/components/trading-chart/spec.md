# Spec Delta

## ADDED Requirements

### Requirement: Double Curve placement and geometry
Line drawing tools and Quick Search SHALL provide Double Curve, distinct from the single Curve tool. Four UTC/raw-price anchors SHALL define two shared endpoints and two independent control points. Double Curve SHALL render two smooth open quadratic paths, each using its own control point, without fill. After each anchor, preview SHALL follow the pointer; the fourth point SHALL commit both curves without changing the chart view.

#### Scenario: Create a Double Curve
- **WHEN** select Double Curve and place two endpoints followed by two control points
- **THEN** two smooth open curves connect the shared endpoints and bend independently toward their respective control points

#### Scenario: Preview and cancel a Double Curve
- **WHEN** place fewer than four anchors, move the pointer, then press Escape
- **THEN** the preview updates from the pending anchors and Escape creates no Double Curve object or history step

### Requirement: Double Curve editing and lifecycle
A committed Double Curve SHALL allow editing each endpoint and control point independently and moving both curves together. Both paths SHALL recalculate from the four anchors and follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit either Double Curve control point
- **WHEN** drag one control-point handle or either endpoint
- **THEN** both paths remain connected at their shared endpoints and the selected curve updates from its changed anchor

#### Scenario: Persist and clear a Double Curve
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** all four anchors persist through history/layout and both curves are cleared with chart-local drawings on source changes
