# Spec Delta

## ADDED Requirements

### Requirement: Keyboard crosshair navigation
When the chart plot has keyboard focus and the Cursor tool is active, `ArrowLeft` and `ArrowRight` SHALL move the crosshair by one adjacent visible display bar. With no local crosshair, navigation SHALL start from the latest visible bar and apply the requested direction. Movement SHALL retain the current vertical price level, or use the main-pane midpoint when none exists. It SHALL clamp at visible edges without changing the viewport.

#### Scenario: Move to an adjacent visible bar
- **WHEN** the focused plot receives `ArrowLeft` or `ArrowRight` in Cursor mode
- **THEN** the crosshair moves exactly one visible display bar in that direction and the viewport stays unchanged

#### Scenario: Start without an active crosshair
- **WHEN** the focused plot receives `ArrowLeft` or `ArrowRight` while no local crosshair is active
- **THEN** the crosshair starts from the latest visible bar, moves one bar in the requested direction and uses the main-pane midpoint for its price level

#### Scenario: Stop at a visible edge
- **WHEN** keyboard navigation reaches the first or last visible bar
- **THEN** further movement in that direction remains at the edge without panning or zooming

### Requirement: Respect non-Cursor drawing modes
Arrow-key navigation SHALL NOT move the crosshair or create a drawing while a drawing tool other than Cursor is active.

#### Scenario: Ignore non-Cursor drawing tools
- **WHEN** the focused plot receives an arrow key while a drawing tool other than Cursor is active
- **THEN** keyboard crosshair navigation does not change the crosshair or create a drawing

### Requirement: Clear keyboard crosshair with Escape
When no drawing or measurement action consumes `Escape`, it SHALL clear an active keyboard crosshair and report the clear through `onCrosshairMove`.

#### Scenario: Clear a keyboard crosshair
- **WHEN** a keyboard crosshair is active and Escape is pressed with no drawing or measurement action to cancel
- **THEN** the crosshair clears and `onCrosshairMove` receives `null`

### Requirement: Synchronize keyboard crosshair movement
When `syncCrosshair` is enabled, a keyboard crosshair move in a visible chart SHALL broadcast the selected display bar's UTC time to other visible panels, which SHALL show their nearest-bar vertical guide without changing their viewport.

#### Scenario: Synchronize a keyboard move
- **WHEN** a focused chart moves its crosshair with an arrow key and `syncCrosshair` is enabled
- **THEN** other visible panels show their nearest-bar vertical guide and report the mapped bar through `onCrosshairMove`
