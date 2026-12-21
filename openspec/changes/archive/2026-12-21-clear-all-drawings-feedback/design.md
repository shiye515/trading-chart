# Design

## Context

See the proposal and clear-all drawings delta. The chart already records drawing-object replacements in history and exposes clear-all through the toolbar, context menu and Quick Search.

## Goals / Non-Goals

**Goals:**

- Give the disabled toolbar button an accurate no-drawings explanation.
- Route all clear-all entry points through one operation that clears durable and transient drawing state.
- Keep clear-all as one undoable object replacement and redraw after it.

**Non-Goals:**

- Changing lock, hide, magnet or stay-in-drawing-mode settings.
- Changing single-object deletion or adding confirmation dialogs.
- Removing the undo history entry for clear-all.

## Decisions

1. **Share one clear callback.** Reuse it from toolbar, context menu and Quick Search instead of duplicating object/selection cleanup. The callback clears pending drawing previews and rectangle gesture state before updating objects; `updateDrawingState` remains responsible for the single undo snapshot.

2. **Explain empty state in the toolbar tooltip.** Keep the control disabled when there are no objects, but replace the generic “not available yet” reason with “No drawing objects are available.”

3. **Preserve global modes.** Do not reset global lock/hide/magnet/stay settings when objects are removed; those settings remain useful for subsequent drawings.

## Risks / Trade-offs

- [Risk] Entry points could drift again. → Have each call the shared callback and retain tests for toolbar, context menu and Quick Search.
- [Risk] A pending multi-click shape could commit after clearing. → Clear its gesture state together with the preview and test that a later pointer-up does not add an object.

## Migration Plan

Update the clear callback and empty-state hint, add regression tests and a patch changeset, then run `pnpm check`. No saved layout or public API migration is needed.
