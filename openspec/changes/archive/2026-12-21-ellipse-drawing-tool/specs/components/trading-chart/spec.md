# Spec Delta

## ADDED Requirements

### Requirement: Ellipse drawing
Geometric shapes SHALL provide an Ellipse tool. Dragging between opposite corners SHALL create an unfilled ellipse whose bounding box follows those two UTC time/raw-price anchors. A press/release without a drag SHALL NOT create an ellipse. Ellipses SHALL preserve their raw-price anchors through viewport, interval and price-scale changes.

#### Scenario: Preview and create an ellipse
- **WHEN** select Ellipse and drag between opposite corners in the price plot
- **THEN** the preview follows the pointer and release creates the corresponding ellipse without changing the view

#### Scenario: Cancel a click without dragging
- **WHEN** select Ellipse and press/release at one point
- **THEN** no ellipse is created and no drawing history step is added

#### Scenario: Select and edit an ellipse
- **WHEN** select an ellipse by its interior or outline and drag its body or an opposite-corner handle
- **THEN** the body move translates both anchors and a handle move changes only its corresponding anchor

#### Scenario: Ellipse drawing lifecycle
- **WHEN** hide, lock, delete, undo/redo, save/load a layout, or change symbol/data source
- **THEN** the ellipse follows the existing drawing-object state, history, layout and chart-lifecycle behavior
