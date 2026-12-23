# Spec Delta

## ADDED Requirements

### Requirement: Edit line drawing color and width
Object Tree SHALL offer a Settings action for Trend line, Arrow line, Polyline, Curve, Double Curve, Horizontal line, Horizontal Ray, Vertical line, Cross line, Extended line and Ray. The editor SHALL show the selected drawing's current color and line width and allow setting color and a width from 0.5 to 8 CSS pixels. Other drawing types SHALL not expose this line-style editor.

#### Scenario: Open line drawing style settings
- **WHEN** select a supported line drawing in Object Tree and choose Settings
- **THEN** an accessible editor shows its current color and line width

#### Scenario: Keep settings limited to line drawings
- **WHEN** select Brush, Highlighter, a marker or a non-line shape in Object Tree
- **THEN** no line color/width Settings action is offered

### Requirement: Save or cancel line drawing style edits
Saving line drawing settings SHALL update the selected drawing's color and line width without changing its anchors or chart view. The style change SHALL create one undoable change and persist through layout save/load. Cancel SHALL leave the drawing and history unchanged.

#### Scenario: Save a line drawing style
- **WHEN** change a line's color and width, then save
- **THEN** the selected drawing rerenders with the new style, keeps its anchors, and Undo restores the prior style

#### Scenario: Cancel a line drawing style edit
- **WHEN** change draft style values and cancel
- **THEN** the drawing and history remain unchanged

#### Scenario: Persist a line drawing style
- **WHEN** save and reload a layout containing an edited line drawing
- **THEN** its saved color and line width are restored
