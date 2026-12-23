# Spec Delta

## ADDED Requirements

### Requirement: Price Label placement and formatting
Annotation tools and Quick Search SHALL provide Price Label. A single click on the price plot SHALL create one drawing at that UTC/raw-price anchor without opening a text editor or changing the chart view. The drawing SHALL show the anchor's value using the same active-scale and effective-precision formatting as the primary price-axis labels in a compact box linked to a point marker at the exact anchor.

#### Scenario: Place a Price Label
- **WHEN** select Price Label and click a chart point
- **THEN** a persistent boxed value and point marker linked to the selected UTC/raw-price appear without changing the view

#### Scenario: Follow price formatting changes
- **WHEN** change the primary price-scale mode or effective price precision
- **THEN** the label value updates using the same formatting as the primary price axis while its raw anchor remains unchanged

### Requirement: Price Label editing and lifecycle
A committed Price Label SHALL be selectable, movable as one object and editable at its anchor. It SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Move and edit a Price Label
- **WHEN** drag the label body or its anchor
- **THEN** the label and point marker move together while preserving one editable raw-price/time anchor

#### Scenario: Persist and clear a Price Label
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** the Price Label preserves its anchor through history/layout and is cleared with chart-local drawings on source changes
