# Spec Delta

## MODIFIED Requirements

### Requirement: Save a line tool style as a session default
The line-style editor SHALL let users opt to use the saved color, width and pattern as the default for future drawings of the same supported line tool. The default SHALL apply only within the current chart component instance, SHALL not alter existing drawings or become part of Undo/Redo, and SHALL be stored with a chart layout when that layout is saved.

#### Scenario: Set a default for one line tool
- **WHEN** save a supported line's style with Use for future drawings of this type enabled
- **THEN** subsequently committed drawings of that same tool type use the saved color, width and pattern; drawings of other types and existing drawings remain unchanged

#### Scenario: Save a style without changing the default
- **WHEN** save a line style with Use for future drawings of this type disabled
- **THEN** only the selected drawing changes and the tool's current default remains unchanged

#### Scenario: Persist defaults in a chart layout
- **WHEN** save and load a layout after setting a line tool style default
- **THEN** the restored layout applies that default to subsequently created drawings of the same tool type

#### Scenario: Load a layout without saved defaults
- **WHEN** load a layout that has no line-tool default field
- **THEN** current per-tool overrides are cleared and future drawings use built-in defaults

#### Scenario: Restore different defaults from different layouts
- **WHEN** save two layouts with different defaults for the same line tool and load each layout
- **THEN** subsequently created lines use the default stored in the currently loaded layout

### Requirement: Reset a line tool session default
Object Tree SHALL offer an action to clear a supported line tool's default when one exists. Clearing a default SHALL restore the built-in style for subsequent drawings of that tool, SHALL not modify existing drawings, and SHALL be reflected when the chart layout is saved.

#### Scenario: Reset a line tool default
- **WHEN** clear a supported line tool's default
- **THEN** future drawings of that type use the built-in theme color, width and Solid pattern while existing drawings keep their styles

#### Scenario: Reset defaults in a saved layout
- **WHEN** clear a line tool default, save the layout and load it again
- **THEN** that tool has no saved override and future drawings use its built-in style

#### Scenario: Reset defaults on a new chart instance
- **WHEN** unmount a chart component and mount a new instance without restoring a layout containing defaults
- **THEN** no line tool defaults from the prior instance are applied
