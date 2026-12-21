# Spec Delta

## ADDED Requirements

### Requirement: Double Top/Bottom pattern drawing
Patterns SHALL provide Double Top/Bottom through the Patterns menu and Quick Search. Three chronological UTC/raw-price anchors SHALL define the first extremum, neckline and second extremum. Both extrema above the neckline SHALL classify a Double Top; both below SHALL classify a Double Bottom. The drawing SHALL show the three-point outline, a dashed horizontal neckline ray to the visible right plot edge and the inferred label.

#### Scenario: Create a Double Top
- **WHEN** place two later-in-time extrema above the middle neckline anchor
- **THEN** the completed drawing is labeled Double Top and displays the outline and right-extending neckline ray

#### Scenario: Create a Double Bottom
- **WHEN** place two later-in-time extrema below the middle neckline anchor
- **THEN** the completed drawing is labeled Double Bottom and displays the outline and right-extending neckline ray

#### Scenario: Reject an invalid anchor sequence
- **WHEN** place anchors out of chronological order, with an extremum on the opposite side of the neckline, or with equal extremum and neckline prices
- **THEN** no object or history step is committed and the pattern tool remains active

#### Scenario: Edit a pattern into an unclassified outline
- **WHEN** edit a committed pattern so its extrema no longer lie on the same side of the neckline
- **THEN** the three-anchor object remains editable and persistable, but its inferred label and neckline ray are hidden until the anchors define a valid top or bottom again

#### Scenario: Preview, edit and persist
- **WHEN** place fewer than three anchors, move a valid completed pattern's anchor or body, then undo/redo or save/load a layout
- **THEN** preview follows the anchors, the pattern and neckline recalculate after edits, and history and layout preserve the three anchors
