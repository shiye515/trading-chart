# Design

## Context

See proposal.md and the spec delta for user-visible behavior. `DrawingObject.style` already stores color and line width and layout validation already persists both. Object Tree currently has inline settings for Fibonacci levels and inline editors for annotation text, but no editor for a line drawing's own style.

## Goals / Non-Goals

**Goals:**

- Let users edit color and width for the Line tools without re-creating a drawing.
- Route style edits through the existing drawing history and layout state.
- Keep style settings limited to line-based tools in the Lines group.

**Non-Goals:**

- Dash/dot styles, opacity, fills, arrowhead options or settings for non-line tools.
- New public APIs, persisted fields or dependencies.

## Decisions

1. **Add an inline Object Tree editor.** A Settings action on supported line drawing rows expands a labelled editor inside Object Tree with a native color input and a numeric line-width input. This follows the existing inline Fibonacci-level settings pattern and avoids nesting a second modal inside the Object Tree dialog. Save and Cancel return focus to the Settings action.

2. **Limit support to the Lines group.** Trend line, Arrow line, Polyline, Curve, Double Curve, Horizontal line, Horizontal Ray, Vertical line, Cross line, Extended line and Ray expose the editor. Brush, Highlighter, markers, shapes, positions, price labels and annotations do not. This avoids exposing line-width controls on tools with separate visual semantics.

3. **Reuse the existing style data and history.** Save sends the edited color and width for the selected drawing only. The current anchors remain unchanged, renderers consume the updated style, and the normal drawing history records one style change. Layout persistence already stores `DrawingStyle`, so no schema migration is needed.

4. **Validate width at the editor boundary.** Accept finite values from 0.5 to 8 CSS pixels in 0.5-pixel steps. Invalid drafts disable Save; valid values preserve the existing positive-width layout invariant.

## Risks / Trade-offs

- [Risk] Browser color inputs expect a supported color format. → Keep the editor limited to line styles already stored as standard CSS color values and initialize from the current style.
- [Risk] A settings action could conflict with Fibonacci's own Settings action. → Show one action per row, selected by the drawing type; keep Fibonacci level settings unchanged.
- [Trade-off] Width is limited to 8 CSS pixels. → This gives ordinary lines a practical range while leaving wider freehand/highlighter strokes under their existing controls.

## Migration Plan

Add a line-drawing type predicate, then wire Object Tree's inline style editor to a TradingChart style-update callback. Verify rendering, history, cancel behavior and layout persistence for line objects. Update README and add a minor changeset; run package/full checks, sync specs, validate and archive before another change. No scratch consumer project was run because the public API and dependencies do not change; behavior will be tested in the existing unit/integration suite.
