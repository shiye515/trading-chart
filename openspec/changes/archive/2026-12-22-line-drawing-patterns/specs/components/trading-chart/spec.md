# Spec Delta

## MODIFIED Requirements

### Requirement: Edit line drawing color and width
Object Tree SHALL offer a Settings action for Trend line, Arrow line, Polyline, Curve, Double Curve, Horizontal line, Horizontal Ray, Vertical line, Cross line, Extended line and Ray. The editor SHALL show the selected drawing's current color, line width and line pattern and allow setting color, width from 0.5 to 8 CSS pixels, and one of Solid, Dashed or Dotted. Other drawing types SHALL not expose this line-style editor.

#### Scenario: Open line drawing style settings
- **WHEN** select a supported line drawing in Object Tree and choose Settings
- **THEN** an accessible editor shows its current color, line width and line pattern

#### Scenario: Keep settings limited to line drawings
- **WHEN** select Brush, Highlighter, a marker or a non-line shape in Object Tree
- **THEN** no line color/width/pattern Settings action is offered

#### Scenario: Choose a line pattern
- **WHEN** choose Dashed or Dotted for a supported line drawing
- **THEN** each of its line paths renders using that pattern while keeping its color, width and anchors

### Requirement: Save or cancel line drawing style edits
Saving line drawing settings SHALL update the selected drawing's color, line width and line pattern without changing its anchors or chart view. The style change SHALL create one undoable change and persist through layout save/load. New line drawings and older layouts without a line pattern SHALL use Solid. Cancel SHALL leave the drawing and history unchanged.

#### Scenario: Save a line drawing style
- **WHEN** change a line's color, width or pattern, then save
- **THEN** the selected drawing rerenders with the new style, keeps its anchors, and Undo restores the prior style

#### Scenario: Cancel a line drawing style edit
- **WHEN** change draft style values and cancel
- **THEN** the drawing and history remain unchanged

#### Scenario: Persist a line drawing style
- **WHEN** save and reload a layout containing an edited line drawing
- **THEN** its saved color, line width and pattern are restored

#### Scenario: Load a layout without a line pattern
- **WHEN** load a layout saved before line patterns were supported
- **THEN** its line drawings use Solid and retain their saved color, width and anchors
