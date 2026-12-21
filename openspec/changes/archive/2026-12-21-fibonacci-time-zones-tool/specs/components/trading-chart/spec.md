# Spec Delta

## ADDED Requirements

### Requirement: Fibonacci Time Zones drawing
The drawing toolbar and Quick Search SHALL provide Fibonacci Time Zones. Two UTC/time-price anchors SHALL define a start bar index and a signed bar-index interval; anchor prices SHALL position the handles but SHALL NOT affect zone positions. The tool SHALL project labeled vertical guides at Fibonacci indices 0, 1, 2, 3, 5, 8, 13, 21, 34, 55 and 89 from the start, following the interval direction.

#### Scenario: Create time zones from bar distance
- **WHEN** place two anchors on distinct source-bar positions
- **THEN** vertical guides appear at the specified Fibonacci multiples of their bar-index distance, including the first anchor at ratio 0 and the second at ratio 1

#### Scenario: Project beyond loaded bars
- **WHEN** a Fibonacci zone index lies beyond the latest loaded bar
- **THEN** the guide follows the chart's bar spacing into the right-side blank area when visible and is clipped at the plot edge

#### Scenario: Timeframe and display-timezone changes
- **WHEN** the chart interval or display timezone changes
- **THEN** anchor UTC times remain fixed and zone indices recalculate from their positions in the current source-bar sequence; timezone formatting does not shift zones

#### Scenario: Coincident anchor positions
- **WHEN** both anchors map to the same source-bar index
- **THEN** only the zone-0 guide is drawn once; no overlapping duplicate zones are emitted

#### Scenario: Preview, edit and persist
- **WHEN** place the first anchor, move the pointer, commit the second anchor, then edit or save/load the drawing
- **THEN** the preview follows time-position geometry, Escape cancels without history, and committed zones update and follow standard drawing selection, undo/redo and layout behavior
