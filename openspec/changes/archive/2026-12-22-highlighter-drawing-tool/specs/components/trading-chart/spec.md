# Spec Delta

## ADDED Requirements

### Requirement: Highlighter translucent freehand path
Annotation tools SHALL provide Highlighter through the drawing toolbar and Quick Search. Pressing on the price plot SHALL begin one freehand path; pointer movement while pressed SHALL append UTC/raw-price points at the same sampling interval as Brush, and release SHALL commit one path when total movement reaches 8 CSS pixels. Highlighter SHALL render as a wide 8 CSS-pixel stroke at 35% opacity using the current drawing color and SHALL clip to the price plot.

#### Scenario: Select Highlighter
- **WHEN** open Annotation tools and choose Highlighter
- **THEN** the menu closes and Highlighter becomes the active drawing tool

#### Scenario: Draw a translucent highlight
- **WHEN** press, move across several chart locations and release
- **THEN** one wide translucent stroke follows the sampled time/raw-price positions while chart data remains visible beneath it

#### Scenario: Ignore a click or tiny stroke
- **WHEN** press and release without moving at least 8 CSS pixels
- **THEN** no Highlighter object or history step is created

#### Scenario: Follow viewport and scale changes
- **WHEN** pan, zoom, change interval or change price-scale mode
- **THEN** the Highlighter remains attached to stored UTC/raw-price points and clipped to the price plot

### Requirement: Highlighter preview and lifecycle
While a Highlighter pointer is pressed, the chart SHALL preview its translucent path. Escape or pointer cancellation SHALL discard an unfinished path without creating history. A committed Highlighter SHALL be selectable and movable as one object, and SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior. After commit, the chart SHALL return to Cursor unless Stay in drawing mode is enabled.

#### Scenario: Preview and cancel a Highlighter stroke
- **WHEN** press and move the pointer, then press Escape or cancel before release
- **THEN** the preview disappears and no Highlighter object or history step remains

#### Scenario: Edit and persist a Highlighter path
- **WHEN** drag a committed Highlighter body, then undo/redo or save/load the layout
- **THEN** all sampled points move together and history/layout preserve the path and style

#### Scenario: Return to Cursor after committing Highlighter
- **WHEN** release a valid Highlighter stroke with Stay in drawing mode disabled, then enable Stay in drawing mode and release another stroke
- **THEN** the first commit selects Cursor while the second keeps Highlighter active
