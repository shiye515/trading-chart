# Spec Delta

## ADDED Requirements

### Requirement: Callout annotation placement
Annotation tools and Quick Search SHALL provide Callout. Two UTC/raw-price anchors SHALL define a pointer target and the text box's upper-left position. After the second anchor, a plain-text editor SHALL open; saving non-empty text SHALL create a callout with a connector from the target to the nearest text-box edge. Cancelling or saving empty text SHALL create no object.

#### Scenario: Select and place a Callout
- **WHEN** select Callout and place a target point followed by a text-box point
- **THEN** the text editor opens and saving non-empty text creates a connected callout without changing the chart view

#### Scenario: Cancel or save empty Callout text
- **WHEN** close the editor or leave its text empty
- **THEN** no Callout object or history step is created and the chart returns to Cursor

#### Scenario: Keep the text box separate from its target
- **WHEN** place the second anchor away from the first
- **THEN** the text box stays at the second anchor and a connector visibly joins it to the first anchor

### Requirement: Callout editing and lifecycle
A committed Callout SHALL expose text editing from Object Tree and allow movement of the whole object or editing of either anchor. It SHALL follow existing selection, lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit Callout text and anchors
- **WHEN** edit text in Object Tree or drag the Callout body or either anchor
- **THEN** the text, box position and connector update while the other anchor remains unchanged

#### Scenario: Persist and clear Callout
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** the Callout preserves both anchors and text through history/layout and is cleared with chart-local drawings on source changes
