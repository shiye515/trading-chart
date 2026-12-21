# Design

## Context

See `proposal.md` for motivation and `specs/components/trading-chart/spec.md` for the behavior contract. Drawing state already passes through `updateDrawingState`; pointer moves update an object repeatedly, while layout restoration replaces drawing state directly. Undo/Redo must capture committed object changes without recording selection, tool mode, viewport movement or every intermediate pointer event.

## Goals / Non-Goals

**Goals:**

- Keep a bounded per-chart history for drawing objects and selection.
- Make one pointer drag one history step, regardless of the number of move events.
- Keep Undo/Redo state synchronized with the toolbar and keyboard shortcuts.

**Non-Goals:**

- History for chart view, axis settings, intervals, styles, themes, indicators, global lock/hide toggles or layout storage itself.
- Persisting history across remounts or layout loads.

## Decisions

1. **Store object snapshots instead of inverse commands.** A snapshot contains the drawing-object list and selected id. Drawing objects are updated immutably, so bounded snapshots are straightforward and include per-level Fib configuration. Action-specific inverse handlers were rejected because each new drawing edit would need its own inverse implementation.

2. **Record at the drawing-state boundary.** `updateDrawingState` records the previous snapshot only when the object list identity changes. Tool/selection-only changes do not enter history. Pointer movement records the pre-drag snapshot on the first actual object update; subsequent move events skip recording until the gesture ends. This keeps a drag as one operation.

3. **Use a 50-entry per-instance ring boundary.** The oldest snapshot is dropped when the limit is exceeded. Undo moves the current snapshot to Redo; Redo moves it back to Undo. Recording a new object change after Undo clears the Redo branch.

4. **Reset history at data boundaries.** A symbol/data-source change and a restored chart layout clear both stacks. The undo snapshot excludes viewport and chart settings, so Undo/Redo preserve the current view, tool mode, global lock/hide settings, indicators and price scale.

5. **Expose actions through existing controls.** `TopToolbar` receives `canUndo`/`canRedo` and callbacks. The chart root handles platform shortcuts only when no modal is open and focus is outside editable controls. Keyboard events keep native text-edit undo inside inputs.

6. **Keep the history logic pure and testable.** A small drawing-history module owns bounded record/undo/redo transitions; `TradingChart` coordinates when to record and when to reset. A command-patch stack was rejected because Fib settings and clear-all require exact object snapshots.

## Risks / Trade-offs

- [Risk] Drag handlers emit many state updates. → Record the snapshot only on the first actual move in each gesture and test a multi-move drag as one Undo.
- [Risk] Mutating an object nested in a snapshot would corrupt earlier history. → Continue immutable updates and copy the stored object list/objects when recording.
- [Risk] History could restore drawings from a different symbol or a saved layout. → Clear both stacks on source changes and layout restoration.
- [Trade-off] Global Hide all/Lock all and view changes are excluded from history. This keeps Undo focused on committed drawing-object edits and avoids restoring unrelated chart state.

## Migration Plan

No persisted format or public API changes are required. Existing drawings remain unchanged. The new history is in-memory only and starts empty for each mounted chart; add a minor changeset for the enabled toolbar behavior.
