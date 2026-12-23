# Spec Delta

## ADDED Requirements

### Requirement: Polyline placement and completion
Line drawing tools and Quick Search SHALL provide Polyline, distinct from freehand Brush. A Polyline SHALL be an open path of at least two distinct UTC/raw-price vertices. Each click SHALL add a vertex, and preview SHALL extend from the last confirmed vertex to the pointer.

#### Scenario: Add vertices and preview a Polyline
- **WHEN** select Polyline, place successive vertices and move the pointer
- **THEN** confirmed segments remain connected and the next segment follows the pointer

### Requirement: Polyline completion
Double-click, touch double-tap or Enter SHALL finish an open Polyline without duplicating its final vertex. Escape SHALL cancel an unfinished path. Attempting to finish with fewer than two distinct vertices SHALL create no object or history step. Completion SHALL not change the chart view and SHALL return Cursor unless Stay in drawing mode is enabled.

#### Scenario: Finish a Polyline
- **WHEN** double-click, touch double-tap or press Enter after placing at least two distinct vertices
- **THEN** one open Polyline is committed with no duplicate final vertex

#### Scenario: Cancel or finish without enough vertices
- **WHEN** press Escape, or try to finish with fewer than two distinct vertices
- **THEN** no Polyline object or history step is created

### Requirement: Polyline editing and lifecycle
A committed Polyline SHALL allow editing each vertex independently and moving the whole path. Its segments SHALL stay connected through edits. Polyline SHALL follow existing lock/hide, delete, undo/redo, layout persistence and symbol/data-source cleanup behavior.

#### Scenario: Edit a Polyline vertex or body
- **WHEN** drag a vertex handle or the path body
- **THEN** the chosen vertex or all vertices move while the path stays connected

#### Scenario: Persist and clear a Polyline
- **WHEN** save/load a layout, undo/redo a change or change symbol/data source
- **THEN** the ordered vertices persist through history/layout and the path is cleared with chart-local drawings on source changes
