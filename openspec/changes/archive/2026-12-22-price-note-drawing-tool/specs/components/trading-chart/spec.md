# Spec Delta

## ADDED Requirements

### Requirement: Price Note placement and content
Annotation tools and Quick Search SHALL provide Price Note. Two UTC/raw-price anchors SHALL define the exact price point and the upper-left position of a separate label box. After the second point, a plain-text editor SHALL open. Saving any note, including an empty note, SHALL create a Price Note whose box always shows the formatted anchor price and then any custom note text; Cancel SHALL create no object.

#### Scenario: Place a Price Note with an explanation
- **WHEN** select Price Note, place a price point and a separate label-box point, enter a note and save
- **THEN** the label shows the formatted price and note in a connected box without changing the chart view

#### Scenario: Save a Price Note without custom text
- **WHEN** place both points and save with the note field empty
- **THEN** a connected Price Note still appears and shows the formatted anchor price alone

#### Scenario: Cancel Price Note placement
- **WHEN** close the note editor before saving
- **THEN** no Price Note object or history step is created and the chart returns to Cursor

### Requirement: Price Note editing and lifecycle
A committed Price Note SHALL expose custom-note editing from Object Tree, including clearing the note while retaining the automatic price. Moving the whole object or editing either anchor SHALL keep the price and optional note connected. The automatic price SHALL follow primary-axis formatting changes. Price Note SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit the optional Price Note text
- **WHEN** edit the note in Object Tree or save an empty note
- **THEN** the custom note changes or clears while the formatted anchor price remains visible

#### Scenario: Persist and clear Price Note
- **WHEN** save/load a layout, undo/redo a change, change price precision/scale mode or change symbol/data source
- **THEN** the Price Note preserves both anchors and optional note through history/layout, updates price formatting and clears with chart-local drawings on source changes
