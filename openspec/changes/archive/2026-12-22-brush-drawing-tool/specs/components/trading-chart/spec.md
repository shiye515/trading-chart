# Spec Delta

## ADDED Requirements

### Requirement: Brush freehand path
Annotation tools SHALL provide Brush through the drawing toolbar and Quick Search. Pressing on the price plot SHALL begin one freehand path; pointer movement while pressed SHALL append time/raw-price points, and releasing SHALL commit a single path. The path SHALL render as a continuous stroke using the active price scale and SHALL be clipped to the price plot.

#### Scenario: Select Brush
- **WHEN** open Annotation tools and choose Brush
- **THEN** the menu closes and Brush becomes the active drawing tool

#### Scenario: Draw a freehand Brush path
- **WHEN** press, move across several chart locations and release
- **THEN** one continuous Brush path follows the sampled time/raw-price positions

#### Scenario: Ignore a click or tiny stroke
- **WHEN** press and release without moving at least 8 CSS pixels
- **THEN** no Brush object or history step is created

#### Scenario: Follow viewport and scale changes
- **WHEN** pan, zoom, change interval or change price-scale mode
- **THEN** the Brush path remains attached to its stored UTC/raw-price points and clipped to the price plot

### Requirement: Brush preview and lifecycle
While a Brush pointer is pressed, the chart SHALL preview the current sampled path. Escape or pointer cancellation SHALL discard an unfinished path without creating history. Brush SHALL be selectable and movable as one object, and SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior. After commit, the chart SHALL return to Cursor unless Stay in drawing mode is enabled.

#### Scenario: Preview and cancel a Brush stroke
- **WHEN** press and move the pointer, then press Escape or cancel the pointer gesture before release
- **THEN** the preview disappears and no Brush object or history step remains

#### Scenario: Edit and persist a Brush path
- **WHEN** drag a committed Brush body, then undo/redo or save/load the layout
- **THEN** all path points move together and history/layout preserve the path and drawing style

#### Scenario: Return to Cursor after committing Brush
- **WHEN** release a valid Brush stroke with Stay in drawing mode disabled, then enable Stay in drawing mode and release another stroke
- **THEN** the first commit selects Cursor while the second keeps Brush active
