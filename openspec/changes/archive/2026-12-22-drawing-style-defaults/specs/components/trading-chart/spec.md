# Spec Delta

## ADDED Requirements

### Requirement: Save a line tool style as a session default
The line-style editor SHALL let users opt to use the saved color, width and pattern as the default for future drawings of the same supported line tool. The default SHALL apply only within the current chart component instance and SHALL not alter existing drawings or become part of Undo/Redo or saved layouts.

#### Scenario: Set a default for one line tool
- **WHEN** save a supported line's style with Use for future drawings of this type enabled
- **THEN** subsequently committed drawings of that same tool type use the saved color, width and pattern; drawings of other types and existing drawings remain unchanged

#### Scenario: Save a style without changing the default
- **WHEN** save a line style with Use for future drawings of this type disabled
- **THEN** only the selected drawing changes and the tool's current default remains unchanged

### Requirement: Reset a line tool session default
Object Tree SHALL offer an action to clear a supported line tool's session default when one exists. Clearing a default SHALL restore the built-in style for subsequent drawings of that tool and SHALL not modify existing drawings.

#### Scenario: Reset a line tool default
- **WHEN** clear a supported line tool's session default
- **THEN** future drawings of that type use the built-in theme color, width and Solid pattern while existing drawings keep their styles

#### Scenario: Reset defaults on a new chart instance
- **WHEN** unmount a chart component and mount a new instance
- **THEN** no line tool session defaults from the prior instance are applied
