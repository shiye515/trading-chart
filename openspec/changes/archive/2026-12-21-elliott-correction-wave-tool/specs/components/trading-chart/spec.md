# Spec Delta

## ADDED Requirements

### Requirement: Elliott Correction Wave drawing
Patterns SHALL provide Elliott Correction Wave through the Patterns menu and Quick Search. Four chronologically ordered UTC/raw-price anchors SHALL represent the correction origin and waves A, B and C. The drawing SHALL connect consecutive anchors with an open polyline and label them `0`, `A`, `B` and `C`. All four anchors SHALL be editable and persist through history and layouts.

#### Scenario: Create a correction wave
- **WHEN** place four anchors in strictly increasing time order
- **THEN** the fourth anchor commits one drawing with a connected 0–A–B–C outline and a matching label at each pivot

#### Scenario: Preview and cancel correction placement
- **WHEN** place fewer than four anchors, move the pointer, and press Escape
- **THEN** the preview connects and labels placed points and follows the pointer; Escape creates no object or history step

#### Scenario: Reject correction anchors out of time order
- **WHEN** place an anchor whose UTC time is not later than the preceding anchor
- **THEN** no correction wave is committed and no history step is added; the tool remains active

#### Scenario: Edit and persist correction anchors
- **WHEN** move an individual anchor or the correction body, then undo/redo or save/load a layout
- **THEN** the connected outline and labels recalculate and all four anchors follow existing drawing history and layout behavior
