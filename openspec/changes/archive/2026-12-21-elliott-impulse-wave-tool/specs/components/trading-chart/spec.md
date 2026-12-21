# Spec Delta

## ADDED Requirements

### Requirement: Elliott Impulse Wave drawing
Patterns SHALL provide Elliott Impulse Wave through the Patterns menu and Quick Search. Six chronologically ordered UTC/raw-price anchors SHALL represent waves 0–5. The drawing SHALL connect consecutive anchors with an open polyline and label each anchor with its wave number. All six anchors SHALL be editable and persist through history and layouts.

#### Scenario: Create a six-point impulse wave
- **WHEN** place six anchors in strictly increasing time order
- **THEN** the sixth anchor commits one drawing with a connected 0–5 outline and a matching number label at each pivot

#### Scenario: Preview and cancel wave placement
- **WHEN** place fewer than six anchors, move the pointer, and press Escape
- **THEN** the preview connects and labels the placed points and follows the pointer; Escape creates no object or history step

#### Scenario: Reject anchors out of time order
- **WHEN** place an anchor whose UTC time is not later than the preceding anchor
- **THEN** no wave is committed and no history step is added; the Elliott Impulse Wave tool remains active

#### Scenario: Edit and persist wave anchors
- **WHEN** move an individual anchor or the wave body, then undo/redo or save/load a layout
- **THEN** the connected outline and labels recalculate and all six anchors follow existing drawing history and layout behavior
