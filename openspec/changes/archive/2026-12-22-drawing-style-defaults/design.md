# Design

## Context

See proposal.md and the delta specs for user-visible behavior. `TradingChart` currently commits every new drawing with the theme crosshair color, 1.5px width and Solid pattern. Saved layouts contain drawing objects only; the chart already keeps transient interaction state outside layout data and drawing history.

## Goals / Non-Goals

**Goals:**

- Keep style overrides per line tool type and per mounted TradingChart instance.
- Apply an override only while constructing a subsequently committed matching line object.
- Keep style defaults out of DrawingState, history and layout serialization.

**Non-Goals:**

- Cross-instance or persisted defaults.
- Changing the style of existing objects when an override is saved or cleared.

## Decisions

1. **Store defaults in component-local React state.** Use a partial map keyed by `LineStyleDrawingType`, holding a complete `DrawingStyle`. A component-local state map resets on unmount and does not affect chart layouts. A module-global map was rejected because it would leak settings across chart instances; adding defaults to `DrawingState` was rejected because ordinary drawing history and layouts should not contain UI defaults.

2. **Make saving a default explicit.** Add a checkbox to the inline editor. Saving still updates the selected drawing through the existing history callback. If checked, the same saved style becomes the selected tool type's session default; if unchecked, an existing default stays unchanged. Defaults themselves do not add a history step. This keeps one selected-object style change undoable without pretending an ephemeral preference belongs to drawing history.

3. **Reset only the future default.** When a tool type has an override, show a Reset default action in its Object Tree row. Activating it clears that type's map entry and leaves the selected and other existing objects intact. Subsequent new objects use the existing built-in style construction.

4. **Read the override only at commit time.** The drawing commit path chooses the tool type's override or the current built-in style before creating the new object. Later editing the default does not mutate objects already in the collection.

## Risks / Trade-offs

- [Risk] A default can persist while a different symbol is selected in the same mounted chart. → The spec scopes it to the component session, while drawing objects remain cleared by existing symbol cleanup; resetting the tool default is always available.
- [Risk] Saving a selected object and its default at once could be mistaken for an undoable preference. → Only the object style update is recorded in drawing history; the checkbox's session-default update is deliberately ephemeral.
- [Trade-off] Defaults are not carried in layouts. → Layouts remain portable drawing snapshots and do not change schema.

## Migration Plan

Add component-local per-tool style defaults, wire the explicit editor checkbox and reset action, and apply the override when committing a new line drawing. Test existing-object immutability, per-type isolation, reset, undo behavior and component remount. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because no public API or package schema changes; behavior will be checked in the existing chart test suite.
