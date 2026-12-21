# Design

## Context

See proposal and modified pattern-drawing requirement. Triangle, Fibonacci Extension and Parallel Channel share three-click placement; drawings persist as UTC/time-price anchors and the renderer handles previews, selection and lifecycle.

## Goals / Non-Goals

**Goals:**

- Add a five-click Head and Shoulders tool alongside Triangle.
- Draw the five-pivot open outline and a separate dashed neckline between pivots two and four.
- Preserve five anchors through edit, hit testing, layouts, undo/redo and object-tree actions.

**Non-Goals:**

- Automatic pattern detection, neckline slope analysis or trading signals.
- Pattern-specific label editing, fills or user-configurable styles.

## Decisions

1. **Generalize the current multi-click drawing session.** Keep one placement state and derive the required anchor count by tool: three for existing tools and five for Head and Shoulders. This avoids a second pointer state machine and retains the committed-anchor/preview distinction.

2. **Store five ordinary anchors in semantic order.** Use the existing `DrawingObject` anchors so viewport changes, symbol lifecycle, history and layout persistence reuse established behavior. Validate exactly five anchors when decoding saved layouts.

3. **Render two paths from the same anchors.** Draw the outline through pivots 1–5; draw a dashed neckline between pivots 2 and 4. Include both paths in hit testing; selected handles remain at all five pivots.

4. **Reuse the Patterns menu glyph.** The menu already groups Triangle under Patterns; the new option shares the generic pattern icon, avoiding a new icon asset while preserving accessible names.

## Risks / Trade-offs

- [Risk] The five semantic pivots may be placed out of conventional shape. → Treat this as a manual drawing and preserve the user's exact anchors.
- [Risk] A partially placed object could enter history. → Commit only on the fifth click; Escape or tool change clears the preview without history.
- [Trade-off] The neckline is a straight segment between pivots two and four. → Keep the tool simple and allow users to edit both pivots directly.

## Migration Plan

Add the new `DrawingType`, menu entry, five-anchor placement, renderer/hit-test/layout support, README note and minor changeset; old drawing layouts retain their current format and values.
