# Spec Delta

## ADDED Requirements

### Requirement: Fibonacci Fan drawing
The drawing toolbar and Quick Search SHALL provide Fibonacci Fan. Two UTC/raw-price anchors SHALL define the fan origin and endpoint. The tool SHALL draw forward rays through the endpoint-time prices at ratios 38.2%, 50% and 61.8%, with ratio and target-price labels. Linear price modes SHALL interpolate raw price; log mode SHALL interpolate log price.

#### Scenario: Create a rising Fibonacci Fan
- **WHEN** place an origin and a later endpoint at a higher price
- **THEN** three rays start at the origin, pass through the projected ratio prices at the endpoint time, extend to the visible right plot edge and show labels

#### Scenario: Create a falling Fibonacci Fan
- **WHEN** place an origin and a later endpoint at a lower price
- **THEN** the same three ratios project between origin and endpoint and the rays extend in the endpoint direction

#### Scenario: Preview, cancel and commit
- **WHEN** place the first anchor, move the pointer, and press Escape; then place both anchors
- **THEN** the preview follows the pointer, Escape creates no object or history step, and two anchors commit one fan without changing the view

#### Scenario: Active price scale interpolation
- **WHEN** draw a Fibonacci Fan in a linear or logarithmic price mode
- **THEN** each ratio target uses linear raw-price interpolation or geometric interpolation in log mode respectively; invalid non-positive log targets are omitted

#### Scenario: Edit and persist Fibonacci Fan
- **WHEN** select the fan and move its body or either anchor, then undo/redo or save/load a layout
- **THEN** all rays and labels recalculate from the two anchors and follow existing drawing history and layout behavior
